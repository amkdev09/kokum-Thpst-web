import React, { useState } from "react";
import { Box, Card, CssBaseline, Toolbar } from "@mui/material";
import Header from "./header";
import SideBar from "./sidebar";
import PatientHeaderTabs from "../components/patientHeaderTabs";

const DRAWER_WIDTH = 240;
const MINI_DRAWER_WIDTH = 60;

const AppLayout = (props) => {
  const {
    inSideMenu,
    showSideMenu,
    isSearch,
    isPatientView,
    children,
    title,
    isTherapyPlan,
    isPatientHome,
  } = props;
  const [open, setOpen] = useState(true);

  const toggleDrawer = () => {
    setOpen((prev) => !prev);
  };

  return (
    <Box
      sx={{
        display: "flex",
        bgcolor: "#fff",
        position: "relative",
      }}
    >
      <Header
        title={title}
        inSideMenu={inSideMenu}
        showSideMenu={showSideMenu}
        drawerWidth={DRAWER_WIDTH}
        isSearch={isSearch}
        isPatientView={isPatientView}
        isTherapyPlan={isTherapyPlan}
        isPatientHome={isPatientHome}
        toggleDrawer={toggleDrawer}
      />
      {(inSideMenu || showSideMenu) && (
        <SideBar
          open={open}
          drawerWidth={DRAWER_WIDTH}
          miniDrawerWidth={MINI_DRAWER_WIDTH}
        />
      )}
      <Box
        component="main"
        sx={{
          flexGrow: 1,
          p: 2,
          mt: 10,
          mx: 1,
          bgcolor: "background.default",
          borderRadius: 2,
          height: "calc(100vh - 90px)",
          overflowY: "auto",
        }}
      >
        {children}
      </Box>
      <Card
        sx={{
          borderRadius: 50,
          position: "absolute",
          bottom: 20,
          right: "50%",
          transform: "translateX(50%)",
          zIndex: 99,
        }}
      >
        {isPatientView && <PatientHeaderTabs />}
      </Card>
    </Box>
  );
};

export default AppLayout;
