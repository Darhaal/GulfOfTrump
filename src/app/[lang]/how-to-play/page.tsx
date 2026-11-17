import { infoRoute } from "../infoRoute";

const route = infoRoute("/how-to-play");

export const generateMetadata = route.generateMetadata;
export default route.Page;
