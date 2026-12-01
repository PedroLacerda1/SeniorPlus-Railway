package org.example.seniorplus.service;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;
import com.azure.storage.queue.QueueClient;
import com.azure.storage.queue.models.QueueErrorCode;
import com.azure.storage.queue.models.QueueStorageException;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AzureStorageServiceTest {

    @Test
    void missingConnectionStringFailsOperationsWithoutConnecting() {
        AzureStorageService service = new AzureStorageService("", "attachments", "reminders", "reminders-failed");
        MockMultipartFile file = new MockMultipartFile("arquivo", "teste.txt", "text/plain", new byte[] {1});

        assertFalse(service.isConfigured());
        assertThrows(IllegalStateException.class, () -> service.uploadArquivo(file));
        assertThrows(IllegalStateException.class, () -> service.enfileirarLembrete("{}"));
    }

    @Test
    void missingFailureQueueIsEmptyButOtherErrorsRemainVisible() {
        AzureStorageService service = new AzureStorageService("configured", "attachments", "reminders", "reminders-failed");
        QueueClient queue = mock(QueueClient.class);
        QueueStorageException error = mock(QueueStorageException.class);
        when(queue.getProperties()).thenThrow(error);
        when(error.getErrorCode()).thenReturn(QueueErrorCode.QUEUE_NOT_FOUND, QueueErrorCode.AUTHORIZATION_FAILURE);
        assertEquals(0, service.countFailureMessages(queue));
        assertThrows(QueueStorageException.class, () -> service.countFailureMessages(queue));
    }
}