import React from "react";
import { TextField } from "@mui/material";
import { FONT_SIZE, SPACING } from "../../constant/lookUpConstant";

const NormalInput = ({ value, onChange, placeholder, sx = {}, ...rest }) => {
  return (
    <TextField
      fullWidth
      value={value || ""}
      placeholder={placeholder || "Enter text"}
      onChange={onChange}
      sx={{
        background: "#fff",
        "& .MuiInputBase-root": {
          fontFamily: "regular",
          fontSize: FONT_SIZE.BODY,
          padding: "0 !important",
        },
        "& .MuiInputLabel-root": {
          fontFamily: "regular",
          fontSize: FONT_SIZE.BODY,
        },
        "& .MuiOutlinedInput-input": {
          fontFamily: "regular",
          fontSize: FONT_SIZE.BODY,
          padding: "0.8rem !important",
        },
        ...sx, // keep user-defined overrides last
      }}
      {...rest}
    />
  );
};

export default NormalInput;
