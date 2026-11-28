package org.example.seniorplus.dto;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.ArrayList;
import java.util.List;

import com.fasterxml.jackson.annotation.JsonSetter;
import lombok.Data;

@Data
public class MedicamentoRequest {
    private String nomeMedicamento;
    private String dosagem;
    private String formaAdministracao = "Oral";
    private String instrucoes;
    private LocalDate dataInicio = LocalDate.now();
    private LocalDate dataFim;
    private List<LocalTime> horarios;
    private boolean repetirDiariamente = true;
    private int intervaloHoras;
    private int intervaloMinutos;
    private String nomeUsuario = "Idoso";
    private String contatoEmergencia;
    private boolean notificarPorEmail;
    private boolean notificarPorApp;
    private boolean notificarPorSms;

    @JsonSetter("dataInicio")
    public void setDataInicioFromJson(Object raw) {
        if (raw == null) {
            this.dataInicio = LocalDate.now();
            return;
        }
        if (raw instanceof LocalDate ld) {
            this.dataInicio = ld;
            return;
        }
        String s = raw.toString().trim();
        if (s.isEmpty()) {
            this.dataInicio = LocalDate.now();
            return;
        }
        try {
            if (s.contains("/")) {
                String[] parts = s.split("/");
                int d = Integer.parseInt(parts[0]);
                int m = Integer.parseInt(parts[1]);
                int y = Integer.parseInt(parts[2]);
                this.dataInicio = LocalDate.of(y, m, d);
            } else {
                this.dataInicio = LocalDate.parse(s);
            }
        } catch (Exception e) {
            this.dataInicio = LocalDate.now();
        }
    }

    @JsonSetter("dataFim")
    public void setDataFimFromJson(Object raw) {
        if (raw == null) {
            this.dataFim = null;
            return;
        }
        if (raw instanceof LocalDate ld) {
            this.dataFim = ld;
            return;
        }
        String s = raw.toString().trim();
        if (s.isEmpty()) {
            this.dataFim = null;
            return;
        }
        try {
            if (s.contains("/")) {
                String[] parts = s.split("/");
                int d = Integer.parseInt(parts[0]);
                int m = Integer.parseInt(parts[1]);
                int y = Integer.parseInt(parts[2]);
                this.dataFim = LocalDate.of(y, m, d);
            } else {
                this.dataFim = LocalDate.parse(s);
            }
        } catch (Exception e) {
            this.dataFim = null;
        }
    }

    @JsonSetter("horarios")
    public void setHorariosFromJson(Object raw) {
        if (raw == null) {
            this.horarios = new ArrayList<>();
            return;
        }
        List<LocalTime> result = new ArrayList<>();
        if (raw instanceof Iterable<?> iterable) {
            for (Object item : iterable) {
                LocalTime lt = parseLocalTime(item);
                if (lt != null) result.add(lt);
            }
        } else if (raw instanceof String str) {
            for (String part : str.split(",")) {
                LocalTime lt = parseLocalTime(part.trim());
                if (lt != null) result.add(lt);
            }
        }
        this.horarios = result;
    }

    private LocalTime parseLocalTime(Object item) {
        if (item == null) return null;
        if (item instanceof LocalTime lt) return lt;
        String s = item.toString().trim();
        if (s.isEmpty()) return null;
        try {
            String[] parts = s.split(":");
            int h = Integer.parseInt(parts[0]);
            int m = parts.length > 1 ? Integer.parseInt(parts[1]) : 0;
            int sec = parts.length > 2 ? Integer.parseInt(parts[2]) : 0;
            return LocalTime.of(h, m, sec);
        } catch (Exception e) {
            return null;
        }
    }
}
