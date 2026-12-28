import type enMessages from "./en";
import common from "./common/common.it.json";
import home from "./home/home.it.json";

const messages = {
  Common: common,
  Home: home,
} satisfies typeof enMessages;

export default messages;
