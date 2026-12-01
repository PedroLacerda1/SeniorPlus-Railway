package org.example.seniorplus.dto;

import org.example.seniorplus.domain.Role;

public class RegisterRequest {
    private String nome;
    private String cpf;
    private String email;
    private String senha;
    private String tipoUsuario; // "Cuidador" ou "Idoso"
    private Role role; // opcional, só pode ser usado por ADMIN
    private boolean aceitaTermos;
    private String versaoTermos;

    // Getters e Setters
    public String getNome() { return nome; }
    public void setNome(String nome) { this.nome = nome; }

    public String getCpf() { return cpf; }
    public void setCpf(String cpf) { this.cpf = cpf; }

    public String getEmail() { return email; }
    public void setEmail(String email) { this.email = email; }

    public String getSenha() { return senha; }
    public void setSenha(String senha) { this.senha = senha; }

    public String getTipoUsuario() { return tipoUsuario; }
    public void setTipoUsuario(String tipoUsuario) { this.tipoUsuario = tipoUsuario; }

    public Role getRole() { return role; }
    public void setRole(Role role) { this.role = role; }

    public boolean isAceitaTermos() { return aceitaTermos; }
    public void setAceitaTermos(boolean aceitaTermos) { this.aceitaTermos = aceitaTermos; }

    public String getVersaoTermos() { return versaoTermos; }
    public void setVersaoTermos(String versaoTermos) { this.versaoTermos = versaoTermos; }
}
