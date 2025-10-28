import * as React from "react";
import Button from "@mui/material/Button";
import Dialog from "@mui/material/Dialog";
import DialogActions from "@mui/material/DialogActions";
import DialogContent from "@mui/material/DialogContent";
import DialogContentText from "@mui/material/DialogContentText";
import DialogTitle from "@mui/material/DialogTitle";
import { FONT_SIZE } from "../constant/lookUpConstant";

const ConfirmDialog = ({
  open,
  onClose,
  title,
  description,
  onConfirm,
  closeText,
  confirmText,
}) => {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      aria-labelledby="alert-dialog-title"
      aria-describedby="alert-dialog-description"
    >
      <DialogTitle
        id="alert-dialog-title"
        sx={{ fontFamily: "semibold", fontSize: FONT_SIZE.TITLE }}
      >
        {title || "Are you sure?"}
      </DialogTitle>
      <DialogContent>
        <DialogContentText
          id="alert-dialog-description"
          sx={{ fontFamily: "regular", fontSize: FONT_SIZE.BODY }}
        >
          {description || "Are you sure you want to do this?"}
        </DialogContentText>
      </DialogContent>
      <DialogActions>
        <Button
          onClick={onClose}
          sx={{
            fontFamily: "regular",
            fontSize: FONT_SIZE.BODY,
            textTransform: "none",
          }}
        >
          {closeText || "Cancel"}
        </Button>
        <Button
          onClick={onConfirm}
          autoFocus
          sx={{
            fontFamily: "regular",
            fontSize: FONT_SIZE.BODY,
            textTransform: "none",
          }}
        >
          {confirmText || "Confirm"}
        </Button>
      </DialogActions>
    </Dialog>
  );
};

export default ConfirmDialog;
