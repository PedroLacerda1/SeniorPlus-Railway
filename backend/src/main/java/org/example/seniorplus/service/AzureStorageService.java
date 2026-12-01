package org.example.seniorplus.service;

import com.azure.storage.blob.BlobClient;
import com.azure.storage.blob.BlobContainerClient;
import com.azure.storage.blob.BlobServiceClientBuilder;
import com.azure.storage.blob.models.BlobHttpHeaders;
import com.azure.storage.queue.QueueClient;
import com.azure.storage.queue.QueueClientBuilder;
import com.azure.storage.queue.models.QueueMessageItem;
import com.azure.storage.queue.models.QueueStorageException;
import com.azure.storage.queue.models.QueueErrorCode;
import com.azure.core.util.Context;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.io.InputStream;
import java.io.ByteArrayInputStream;
import java.time.Duration;
import java.util.UUID;

@Service
public class AzureStorageService {

    private final String connectionString;
    private final String containerName;
    private final String queueName;
    private final String failedQueueName;

    public AzureStorageService(@Value("${azure.storage.connection-string:}") String connectionString,
                               @Value("${azure.storage.container-name:anexos-seniorplus}") String containerName,
                               @Value("${azure.storage.queue-name:lembretes-medicacao}") String queueName,
                               @Value("${azure.storage.failed-queue-name:lembretes-medicacao-failed}") String failedQueueName) {
        this.connectionString = connectionString;
        this.containerName = containerName;
        this.queueName = queueName;
        this.failedQueueName = failedQueueName;
    }

    public boolean isConfigured() {
        return connectionString != null && !connectionString.isBlank();
    }

    public String uploadArquivo(MultipartFile arquivo) throws IOException {
        requireConfiguration();
        BlobContainerClient containerClient = new BlobServiceClientBuilder()
                .connectionString(connectionString)
                .buildClient()
                .getBlobContainerClient(containerName);

        String nomeUnico = UUID.randomUUID().toString();
        BlobClient blobClient = containerClient.getBlobClient(nomeUnico);
        try (InputStream inputStream = arquivo.getInputStream()) {
            blobClient.upload(inputStream, arquivo.getSize(), true);
        }
        return blobClient.getBlobUrl();
    }

    public String uploadProfilePhoto(byte[] contents, String contentType, String kind) {
        requireConfiguration();
        String name = UUID.randomUUID().toString();
        BlobClient blob = blobClient("perfis/" + kind + "/" + name);
        blob.upload(new ByteArrayInputStream(contents), contents.length, true);
        blob.setHttpHeaders(new BlobHttpHeaders().setContentType(contentType));
        return name;
    }

    public ProfilePhotoData downloadProfilePhoto(String name, String kind) {
        requireConfiguration();
        BlobClient blob = blobClient("perfis/" + kind + "/" + name);
        String contentType = blob.getProperties().getContentType();
        return new ProfilePhotoData(blob.downloadContent().toBytes(), contentType);
    }

    public record ProfilePhotoData(byte[] contents, String contentType) {}

    private BlobClient blobClient(String name) {
        return new BlobServiceClientBuilder().connectionString(connectionString).buildClient()
                .getBlobContainerClient(containerName).getBlobClient(name);
    }

    public void enfileirarLembrete(String payloadJson) {
        queueClient().sendMessage(payloadJson);
    }

    public QueueStatus queueStatus() {
        requireConfiguration();
        requireDistinctFailureQueue();
        QueueClient failedQueue = queueClient(failedQueueName);
        long failedCount = countFailureMessages(failedQueue);
        return new QueueStatus(queueName, queueClient().getProperties().getApproximateMessagesCount(),
                failedQueueName, failedCount);
    }

    public record QueueStatus(String nome, long quantidadeAproximada, String filaFalhas, long falhasAproximadas) {}

    long countFailureMessages(QueueClient queue) {
        try {
            return queue.getProperties().getApproximateMessagesCount();
        } catch (QueueStorageException error) {
            if (QueueErrorCode.QUEUE_NOT_FOUND.equals(error.getErrorCode())) return 0;
            throw error;
        }
    }

    public void enfileirarFalha(String payloadJson) {
        requireDistinctFailureQueue();
        QueueClient failedQueue = queueClient(failedQueueName);
        failedQueue.createIfNotExists();
        failedQueue.sendMessage(payloadJson);
    }

    public Iterable<QueueMessageItem> receberLembretes() {
        return queueClient().receiveMessages(10, Duration.ofMinutes(5), Duration.ofSeconds(15), Context.NONE);
    }

    public void confirmarLembrete(QueueMessageItem message) {
        queueClient().deleteMessage(message.getMessageId(), message.getPopReceipt());
    }

    private QueueClient queueClient() {
        return queueClient(queueName);
    }

    private QueueClient queueClient(String name) {
        requireConfiguration();
        return new QueueClientBuilder()
                .connectionString(connectionString)
                .queueName(name)
                .buildClient();
    }

    private void requireConfiguration() {
        if (!isConfigured()) {
            throw new IllegalStateException("Azure Storage connection string is not configured");
        }
    }

    private void requireDistinctFailureQueue() {
        if (queueName.equals(failedQueueName)) {
            throw new IllegalStateException("Azure reminder and failure queues must be distinct");
        }
    }
}