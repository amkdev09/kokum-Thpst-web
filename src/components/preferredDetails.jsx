import { Box, Stack, Chip, Skeleton } from "@mui/material";
import SemiBoldText from "./typography/semiBoldText";
import { FONT_SIZE, SPACING } from "../constant/lookUpConstant";
import RegularText from "./typography/regularText";

const PreferredDetails = ({
  loading,
  preferredInterest = [],
  preferredActivity = [],
}) => {
  const renderChips = (items) =>
    items.length ? (
      <Stack direction="row" flexWrap="wrap" gap={1}>
        {items.map((item, i) => (
          <Chip
            key={i}
            label={item}
            variant="filled"
            sx={{
              backgroundColor: "secondary.white",
              boxShadow: 1,
              fontFamily: "regular",
              fontSize: FONT_SIZE.BODY,
            }}
          />
        ))}
      </Stack>
    ) : (
      <RegularText sx={{ color: "text.secondary" }}>
        No data available
      </RegularText>
    );

  return (
    <Box mt={SPACING.XXS}>
      <Stack gap={1} mb={SPACING.XXS}>
        <SemiBoldText>Preferred Interest</SemiBoldText>
        {loading ? (
          <Skeleton
            variant="rectangular"
            height={40}
            sx={{ borderRadius: 1 }}
          />
        ) : (
          renderChips(preferredInterest)
        )}
      </Stack>

      <Stack gap={1}>
        <SemiBoldText>Preferred Activity</SemiBoldText>
        {loading ? (
          <Skeleton
            variant="rectangular"
            height={40}
            sx={{ borderRadius: 1 }}
          />
        ) : (
          renderChips(preferredActivity)
        )}
      </Stack>
    </Box>
  );
};

export default PreferredDetails;
