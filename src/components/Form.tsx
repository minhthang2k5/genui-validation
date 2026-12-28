import type { FormComponent } from "../types";

export function Form({ fields, submitLabel }: FormComponent) {
  return (
    <form className="genui-form" onSubmit={(e) => e.preventDefault()}>
      {fields.map((field, index) => (
        <label key={index} className="genui-field">
          <span className="genui-field__label">{field.label}</span>
          {field.inputType === "select" ? (
            <select name={field.name} className="genui-field__control">
              {field.options!.map((option, optIndex) => (
                <option key={optIndex} value={option}>
                  {option}
                </option>
              ))}
            </select>
          ) : (
            <input
              name={field.name}
              type={field.inputType}
              className="genui-field__control"
            />
          )}
        </label>
      ))}
      <button type="submit" className="genui-button genui-button--primary">
        {submitLabel}
      </button>
    </form>
  );
}
