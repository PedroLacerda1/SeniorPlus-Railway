package org.example.seniorplus.domain;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.util.ArrayList;
import java.time.LocalDate;
import java.util.List;
import java.util.Objects;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "cuidadores")
@JsonIgnoreProperties({"enderecos", "hibernateLazyInitializer", "handler"})
public class Cuidador extends BaseEntity {
    private static final long serialVersionUID = 1L;

    @Id
    @Column(length = 14, nullable = false, unique = true)
    private String cpf;
    
    @Column(length = 20)
    private String rg;
    
    @Column(nullable = false)
    private String nome;
    
    @Column(unique = true)
    private String email;
    
    private LocalDate dataNascimento;
    
    @Column(length = 20)
    private String telefone;

    @Getter @Setter
    @Column(name = "profile_display_name")
    private String displayName;

    @Getter @Setter
    @Column(name = "profile_headline")
    private String headline;

    @Getter @Setter
    @Column(name = "profile_about", columnDefinition = "TEXT")
    private String about;

    @Getter @Setter
    @Lob
    @Column(name = "profile_photo_url")
    private String fotoUrl;

    @Getter @Setter
    @Column(name = "profile_phone")
    private String profilePhone;

    @Getter @Setter
    @Column(name = "profile_email")
    private String profileEmail;

    @Getter @Setter
    @Column(name = "profile_connection_message", columnDefinition = "TEXT")
    private String connectionMessage;

    @OneToMany(cascade = CascadeType.ALL, orphanRemoval = true)
    @JoinColumn(name = "cuidador_id")
    private List<Endereco> enderecos = new ArrayList<>();

    public Cuidador() {}

    public Cuidador(String cpf, String rg, String nome, String email, LocalDate dataNascimento, String telefone) {
        this.cpf = cpf;
        this.rg = rg;
        this.nome = nome;
        this.email = email;
        this.dataNascimento = dataNascimento;
        this.telefone = telefone;
    }

    public String getCpf() {
        return cpf;
    }

    public void setCpf(String cpf) {
        this.cpf = cpf;
    }

    public String getRg() {
        return rg;
    }

    public void setRg(String rg) {
        this.rg = rg;
    }

    public String getNome() {
        return nome;
    }

    public void setNome(String nome) {
        this.nome = nome;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public LocalDate getDataNascimento() {
        return dataNascimento;
    }

    public void setDataNascimento(LocalDate dataNascimento) {
        this.dataNascimento = dataNascimento;
    }

    public String getTelefone() {
        return telefone;
    }

    public void setTelefone(String telefone) {
        this.telefone = telefone;
    }

    public List<Endereco> getEnderecos() {
        return enderecos;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        Cuidador cuidador = (Cuidador) o;
        return Objects.equals(cpf, cuidador.cpf);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(cpf);
    }
}
