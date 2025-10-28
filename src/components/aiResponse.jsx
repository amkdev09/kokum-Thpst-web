import React from "react";
import { Box } from "@mui/material";
import RegularText from "./typography/regularText";
import SemiBoldText from "./typography/semiBoldText";

// Utility: Extract plain text safely from different formats
const extractTextContent = (value) => {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(extractTextContent).join(" ");
  if (value && typeof value === "object") {
    return extractTextContent(value.content || value.text || "");
  }
  return value == null ? "" : String(value);
};

const RenderFormattedText = ({ textLike }) => {
  let text = extractTextContent(textLike);
  if (!text) return null;

  // Bold specific phrases
  text = text
    .replace(/(instant suggestions:)/gi, "$1")
    .replace(/(recommendations:)/gi, "$1");

  const parts = text.split(/(\*\*.*?\*\*)/g);

  const formattedOutput = parts.flatMap((part, index) => {
    const subParts = part.split(/(\[.*?\])/g);
    return subParts.map((subPart, subIndex) => {
      if (/^\[.*\]$/.test(subPart)) {
        const items = subPart
          .slice(1, -1)
          .split(",")
          .map((item) => item.trim())
          .filter(Boolean);

        return (
          <Box
            key={`list-${index}-${subIndex}`}
            sx={{ display: "block", mt: 1 }}
          >
            {items.map((item, i) => (
              <RegularText key={`item-${index}-${subIndex}-${i}`}>
                {i + 1}. {item}
              </RegularText>
            ))}
          </Box>
        );
      }

      return (
        <RegularText key={`text-${index}-${subIndex}`}>{subPart}</RegularText>
      );
    });
  });

  return (
    <Box sx={{ whiteSpace: "pre-wrap", color: "text.primary", fontSize: 16 }}>
      {formattedOutput}
    </Box>
  );
};

export default RenderFormattedText;
