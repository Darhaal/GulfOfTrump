import { infoRoute } from "../infoRoute";

const route = infoRoute("/dates");

export const generateMetadata = route.generateMetadata;
export default route.Page;
