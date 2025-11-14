import { useState } from "react";
import { Controller } from "react-hook-form";
import Select from "react-select";

export function FormSelect({
  label,
  name,
  control,
  error,
  options = [],
  optionLabel = "",
  optionValue = "",
  required = false,
  disabled = false,
  isMulti = false,
  className = "w-full",
  styles,
}) {
  if (!control) {
    console.error(`FormSelect: "control" prop is missing for "${name}"`);
    return null;
  }
  const [isFocused, setIsFocused] = useState(true);
  return (
    <div className="relative w-full">

      <Controller
        name={name}
        control={control}
        rules={{ required }}
        render={({ field }) => {
          return (
            <>
              <Select
                {...field}
                isMulti={isMulti}
                options={options.map((opt) => ({
                  label: opt[optionLabel],
                  value: opt[optionValue],
                }))}
                onFocus={() => setIsFocused(true)}
                onBlur={() => setIsFocused(false)}
                styles={styles}
                isDisabled={disabled}
                className={className}
                classNamePrefix="react-select"
                onChange={(selected) => {
                  field.onChange(
                    isMulti
                      ? selected.map((item) => item.value)
                      : selected?.value || ""
                  );
                }}
                value={
                  isMulti
                    ? options
                        .filter((opt) =>
                          field.value?.includes(opt[optionValue])
                        )
                        .map((opt) => ({
                          label: opt[optionLabel],
                          value: opt[optionValue],
                        }))
                    : options.find(
                        (opt) => opt[optionValue] === field.value
                      ) && {
                        label: options.find(
                          (opt) => opt[optionValue] === field.value
                        )[optionLabel],
                        value: field.value,
                      }
                }
              />
              <label
                className={`absolute left-4 text-bg-section-background transition-all duration-200 pointer-events-none
                ${
                  isFocused || field.value
                    ? "text-xs -top-2 bg-card px-1"
                    : "top-2 text-sm"
                }`}
              >
                {label}
                {required && <span className="text-red-500 ml-1">*</span>}
              </label>
            </>
          );
        }}
      />

      {error && <p className="text-red-500 text-xs mt-1">{error.message}</p>}
    </div>
  );
}
