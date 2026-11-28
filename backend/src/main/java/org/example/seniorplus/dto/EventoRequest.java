package org.example.seniorplus.dto;

import java.time.LocalDate;
import java.time.LocalTime;

import com.fasterxml.jackson.annotation.JsonSetter;
import lombok.Data;

@Data
public class EventoRequest {
    private String titulo;
    private String descricao;
    private LocalDate data;
    private LocalTime horaInicio;
    private LocalTime horaFim;
    private String categoria;
    private String localEvento;
    private String observacoes;
    private String status;

    @JsonSetter("data")
    public void setDataFromJson(Object raw) {
        if (raw == null) {
            this.data = null;
            return;
        }
        if (raw instanceof LocalDate ld) {
            this.data = ld;
            return;
        }
        String str = raw.toString().trim();
        if (str.isEmpty()) {
            this.data = null;
            return;
        }
        try {
            if (str.contains("/")) {
                String[] parts = str.split("/");
                int d = Integer.parseInt(parts[0]);
                int m = Integer.parseInt(parts[1]);
                int y = Integer.parseInt(parts[2]);
                this.data = LocalDate.of(y, m, d);
            } else if (str.contains("-")) {
                this.data = LocalDate.parse(str);
            }
        } catch (Exception e) {
            this.data = null;
        }
    }

    @JsonSetter("horaInicio")
    public void setHoraInicioFromJson(Object raw) {
        this.horaInicio = parseTime(raw);
    }

    @JsonSetter("horaFim")
    public void setHoraFimFromJson(Object raw) {
        this.horaFim = parseTime(raw);
    }

    private LocalTime parseTime(Object item) {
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
