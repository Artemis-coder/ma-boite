import React, { Children, isValidElement } from "react";
import { Select as AntSelect } from "antd";

// Liste déroulante -> antd Select. Accepte toujours des <option> en enfants
// et appelle onChange({ target: { value } }) comme un <select> natif.
const toOptions = (children) => {
  const out = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    if (child.type === "optgroup") {
      out.push({ label: child.props.label, options: toOptions(child.props.children) });
    } else if (child.type === "option") {
      const label = Children.toArray(child.props.children).join("");
      out.push({ value: child.props.value ?? label, label, disabled: child.props.disabled });
    } else if (child.type === React.Fragment) {
      out.push(...toOptions(child.props.children));
    }
  });
  return out;
};

export function Select({ value, onChange, children, style, wrapperStyle, placeholder, disabled }) {
  const options = toOptions(children);
  const hasSearch = options.length > 8;
  return (
    <div style={wrapperStyle}>
      <AntSelect
        value={value === "" || value == null ? (options.some((o) => o.value === "") ? "" : undefined) : value}
        onChange={(v) => onChange?.({ target: { value: v ?? "" } })}
        options={options}
        placeholder={placeholder}
        disabled={disabled}
        showSearch={hasSearch ? { optionFilterProp: "label" } : false}
        style={{ width: "100%", ...style }}
        popupMatchSelectWidth={false}
      />
    </div>
  );
}
