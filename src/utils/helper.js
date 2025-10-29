import dayjs from "dayjs";
import localizedFormat from "dayjs/plugin/localizedFormat";
import utc from "dayjs/plugin/utc";

const today = (type = "YYYY-MM-DD") => {
  const now = new Date();

  const pad = (num) => String(num).padStart(2, "0");

  const format12Hour = (date) => {
    const hours = date.getHours();
    const minutes = pad(date.getMinutes());
    const ampm = hours >= 12 ? "PM" : "AM";
    const hour12 = hours % 12 || 12;
    return `${hour12}:${minutes} ${ampm}`;
  };

  switch (type) {
    case "YYYY-MM-DD":
      // ISO-like format in local time
      return new Intl.DateTimeFormat("en-CA", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);

    case "YYYY-MM-DD HH:mm:ss":
      return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(
        now.getDate()
      )} ${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(
        now.getSeconds()
      )}`;

    case "DD/MM/YYYY":
      return new Intl.DateTimeFormat("en-GB", {
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
      }).format(now);

    case "DD/MM/YYYY HH:mm:ss":
      return `${pad(now.getDate())}/${pad(
        now.getMonth() + 1
      )}/${now.getFullYear()} ${pad(now.getHours())}:${pad(
        now.getMinutes()
      )}:${pad(now.getSeconds())}`;

    case "time":
      return format12Hour(now); // e.g. "7:45 PM"

    case "DD":
      return pad(now.getDate());

    case "MM":
      return pad(now.getMonth() + 1);

    case "YYYY":
      return now.getFullYear();

    case "date":
    default:
      // Full local Date object — works with getDate(), getHours(), etc.
      return now;
  }
};

dayjs.extend(localizedFormat);
dayjs.extend(utc);

// ✅ Format as local 12-hour time (e.g., 3:25 PM)
const formatLocal12Hour = (time) => {
  const date = dayjs(time);
  if (!date.isValid()) return "";
  return date.local().format("h:mm A");
};

// ✅ Format as local date (e.g., Tue, 28 Oct 2025)
const formatLocalDate = (isoDate) => {
  const date = dayjs(isoDate);
  if (!date.isValid()) return "";
  return date.local().format("ddd, DD MMM YYYY");
};

// ✅ Format as date and time (e.g., Tue, 28 Oct 2025, 03:25 PM)
const formatToDateAndTime = (time) => {
  const date = dayjs(time);
  if (!date.isValid()) return "";
  return date.local().format("ddd, DD MMM YYYY, hh:mm A");
};

// ✅ Flexible formatter (default "YYYY-MM-DD")
const formatDate = (isoString, format = "YYYY-MM-DD") => {
  const date = dayjs(isoString);
  if (!date.isValid()) return "";
  return date.local().format(format);
};

export {
  today,
  formatLocal12Hour,
  formatLocalDate,
  formatToDateAndTime,
  formatDate,
};
