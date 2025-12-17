// Configuration for ArcGIS application

const CONFIG = {
  apiKey: "AAPTxy8BH1VEsoebNVZXo8HurEgdsxN_WfCGs2RqOrNfQW8VulJDY0K9jA0e0QITBUrY6ze4iDm7gGrfnir2Ri5GHwWzw-WqgzUMlQ-Q9B0fa0lpK0zbqoc2sktDyFVJfcEI6nPQn1EnBLvQZAKKvogpUvf9uM-v-c9Ov6xOB18dTpZFTVu-TYgfxLZT3XeGw3kBB2a2F7bO9FIIDUWl8F4ddrvfZVaoA5a5DNk-s3FZKxCTQU90Oj9gImN0eqJvrLprAT1_eMwue8gT",
  jobsServiceUrl: "https://services.arcgis.com/HRPe58bUyBqyyiCt/arcgis/rest/services/AvailableJobs/FeatureServer/1",
  mapCenter: [-87.91041719164826, 41.98162640624574], // Chicago
  defaultZoom: 13,
  defaultBasemap: "arcgis-streets",
  salaryRange: {
    min: 40000,
    max: 150000,
    step: 5000,
    default: 40000
  }
};
