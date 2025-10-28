import React from "react";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import { Autocomplete, CircularProgress, TextField } from "@mui/material";

const AutoComplete = ({ options = [], loading, value, onChange, ...rest }) => {
  return (
    <Autocomplete
      options={options}
      getOptionLabel={(opt) => opt.label || ""}
      value={options.find((p) => p.value === value) || null}
      onChange={(_, newVal) => onChange(newVal ? newVal.value : "")}
      isOptionEqualToValue={(o, v) => o?.value === v?.value}
      sx={{
        background: "#fff",
        "& .MuiInputBase-root": {
          fontFamily: "regular",
          fontSize: FONT_SIZE.BODY,
        },
        "& .MuiInputLabel-root": {
          fontFamily: "regular",
          fontSize: FONT_SIZE.BODY,
        },
        "& .MuiOutlinedInput-input": {
          fontFamily: "regular",
          fontSize: FONT_SIZE.BODY,
          p: "0.2rem !important",
        },
      }}
      slotProps={{
        popper: {
          sx: {
            "& .MuiAutocomplete-option": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
            },
          },
        },
      }}
      renderInput={(params) => (
        <TextField
          {...params}
          placeholder="Select Patient"
          variant="outlined"
          InputProps={{
            ...params.InputProps,
            endAdornment: (
              <>
                {loading && <CircularProgress size={16} sx={{ mr: 1 }} />}
                {params.InputProps.endAdornment}
              </>
            ),
          }}
          {...rest}
        />
      )}
    />
  );
};

export default AutoComplete;
