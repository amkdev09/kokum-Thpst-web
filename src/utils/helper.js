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

const formatLocal12Hour = (time) => {
  const date = time instanceof Date ? time : new Date(time);

  if (isNaN(date.getTime())) {
    return "";
  }

  const dates = date.toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });

  return dates;
};

const formatLocalDate = (isoDate) => {
  const d = new Date(isoDate);
  return d.toLocaleDateString([], {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
};

const formatToDateAndTime = (time) => {
  const date = time instanceof Date ? time : new Date(time);

  if (isNaN(date.getTime())) {
    return "";
  }

  return date.toLocaleString([], {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
};

function formatDate(isoString, format = "YYYY-MM-DD") {
  const date = new Date(isoString);

  const map = {
    DD: String(date.getUTCDate()).padStart(2, "0"),
    MM: String(date.getUTCMonth() + 1).padStart(2, "0"),
    YYYY: date.getUTCFullYear(),
  };

  return format.replace(/DD|MM|YYYY/g, (match) => map[match]);
}

export {
  today,
  formatLocal12Hour,
  formatLocalDate,
  formatToDateAndTime,
  formatDate,
};
