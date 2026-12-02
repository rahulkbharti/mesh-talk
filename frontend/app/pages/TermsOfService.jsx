import { Link } from "react-router-dom";
import { Link as MuiLink } from "@mui/material";
import LegalPage from "../components/LegalPage";

const sections = [
  {
    heading: "Who can use MeshTalk",
    body: (
      <>
        You must be at least 18 years old. By using MeshTalk you confirm that you are, and that using it is
        legal where you live.
      </>
    ),
  },
  {
    heading: "Your behaviour",
    body: (
      <>
        You agree to follow the <MuiLink component={Link} to="/community-guidelines">
          Community Guidelines
        </MuiLink>. You are
        responsible for what you show, say and share. Do not record or screenshot people without their
        consent.
      </>
    ),
  },
  {
    heading: "Moderation",
    body: (
      <>
        Anyone can report the person they are talking to. People who are reported repeatedly are
        automatically banned for a period of time. We may also block access at our discretion, without
        notice, to keep the service safe.
      </>
    ),
  },
  {
    heading: "Strangers are strangers",
    body: (
      <>
        You are matched with people you do not know. We do not verify identities and cannot control what
        other users do. Leave or report any chat that makes you uncomfortable.
      </>
    ),
  },
  {
    heading: "Disclaimer",
    body: (
      <>
        MeshTalk is provided &quot;as is&quot;, without warranties of any kind. We do not guarantee that the
        service will be available, uninterrupted or error-free, and to the extent permitted by law we are
        not liable for any loss arising from your use of it.
      </>
    ),
  },
  {
    heading: "Changes",
    body: (
      <>
        We may update these terms. Continuing to use MeshTalk after a change means you accept the updated
        terms.
      </>
    ),
  },
];

const TermsOfService = () => (
  <LegalPage title="Terms of Service" effective="2 December 2026" sections={sections} />
);

export default TermsOfService;
