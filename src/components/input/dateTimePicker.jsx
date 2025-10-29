import React from "react";
import { DatePicker, TimePicker } from "@mui/x-date-pickers";
import { FONT_SIZE } from "../../constant/lookUpConstant";
import dayjs from "dayjs";

const DateTimePicker = ({ value, onChange, type = "date" }) => {
  return type === "date" ? (
    <DatePicker
      value={value || dayjs(new Date())}
      onChange={(v) => onChange(v)}
      format="DD MMM, YYYY"
      slotProps={{
        textField: {
          fullWidth: true,
          sx: {
            background: "#fff !important",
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
              padding: "0.8rem !important",
            },
            "& .MuiPickersSectionList-root": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
              padding: "0.8rem !important",
            },
            "& .MuiIconButton-root": {
              color: "primary.icon",
            },
          },
        },
        popper: {
          sx: {
            "& .MuiPickersDay-root": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
            },
            "& .MuiDayCalendar-weekDayLabel": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
            },
            "& .MuiPickersCalendarHeader-label": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
            },
            "& .MuiPickersYear-root": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
            },
            "& .MuiButtonBase-root": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
            },
            "& .MuiPickersSectionList-root": {
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
              padding: "0.8rem !important",
            },
          },
        },
      }}
    />
  ) : (
    type === "time" && (
      <TimePicker
        value={value}
        onChange={(v) => v && onChange(v)}
        ampm
        minutesStep={1}
        format="hh:mm A"
        slotProps={{
          textField: {
            fullWidth: true,
            sx: {
              background: "#fff !important",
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
              },
              "& .MuiPickersSectionList-root": {
                fontFamily: "regular",
                fontSize: FONT_SIZE.BODY,
                padding: "0.8rem !important",
              },
              "& .MuiButtonBase-root": {
                color: "primary.icon",
              },
            },
          },
          popper: {
            sx: {
              "& .MuiClockPointer-root": {
                fontFamily: "regular",
                fontSize: FONT_SIZE.BODY,
              },
              "& .MuiClockNumber-root": {
                fontFamily: "regular",
                fontSize: FONT_SIZE.BODY,
              },
              "& .MuiPickersToolbarText-root": {
                fontFamily: "regular",
                fontSize: FONT_SIZE.BODY,
              },
              "& .MuiButtonBase-root": {
                fontFamily: "regular",
                fontSize: FONT_SIZE.BODY,
              },
            },
          },
        }}
      />
    )
  );
};

export default DateTimePicker;
