import { infoRoute } from "../infoRoute";

const route = infoRoute("/download");

export const generateMetadata = route.generateMetadata;
export default route.Page;
