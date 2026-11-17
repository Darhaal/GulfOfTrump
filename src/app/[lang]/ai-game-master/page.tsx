import { infoRoute } from "../infoRoute";

const route = infoRoute("/ai-game-master");

export const generateMetadata = route.generateMetadata;
export default route.Page;
