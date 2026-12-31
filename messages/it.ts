import type enMessages from "./en";
import auth from "./auth/auth.it.json";
import common from "./common/common.it.json";
import dashboard from "./dashboard/dashboard.it.json";
import home from "./home/home.it.json";
import legal from "./legal/legal.it.json";
import medications from "./medications/medications.it.json";
import therapies from "./therapies/therapies.it.json";

const messages = {
  Auth: auth,
  Common: common,
  Dashboard: dashboard,
  Home: home,
  Legal: legal,
  Medications: medications,
  Therapies: therapies,
} satisfies typeof enMessages;

export default messages;
