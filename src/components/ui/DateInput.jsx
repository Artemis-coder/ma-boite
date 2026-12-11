import React from "react";
import { DatePicker } from "antd";
import dayjs from "dayjs";
import "dayjs/locale/fr";

dayjs.locale("fr");

// Champ date -> antd DatePicker. Garde l'interface d'un <input type="date"> :
// value "AAAA-MM-JJ" et onChange({ target: { value } }).
export function DateInput({ value, onChange, style, disabled, placeholder = "Choisir une date", required }) {
  const d = value ? dayjs(value) : null;
  return (
    <DatePicker
      value={d && d.isValid() ? d : null}
      onChange={(v) => onChange?.({ target: { value: v ? v.format("YYYY-MM-DD") : "" } })}
      format="DD/MM/YYYY"
      placeholder={placeholder}
      disabled={disabled}
      allowClear={!required}
      style={{ width: "100%", ...style }}
    />
  );
}
