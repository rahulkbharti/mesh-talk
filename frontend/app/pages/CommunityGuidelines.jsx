import LegalPage from "../components/LegalPage";

const sections = [
  {
    heading: "18+ only",
    body: <>MeshTalk is for adults. If someone appears to be under 18, end the chat and report them.</>,
  },
  {
    heading: "Be respectful",
    body: <>No harassment, bullying, threats, hate speech or discrimination. Everyone is here to meet people.</>,
  },
  {
    heading: "Keep your clothes on",
    body: (
      <>
        No nudity, sexual acts or sexual content, no graphic violence, and no illegal activity on camera or
        in chat.
      </>
    ),
  },
  {
    heading: "No spam or scams",
    body: <>No advertising, links to paid content, begging for money, or attempts to move people to other platforms for scams.</>,
  },
  {
    heading: "Protect your privacy",
    body: (
      <>
        Do not share your full name, address, school, workplace, phone number or financial details, and
        never ask others for theirs. Do not record or screenshot anyone without their consent.
      </>
    ),
  },
  {
    heading: "Report, don't engage",
    body: (
      <>
        Use the flag button to report anyone breaking these rules. The chat ends instantly and you will not
        be matched with them again. People who are reported repeatedly are banned automatically.
      </>
    ),
  },
];

const CommunityGuidelines = () => (
  <LegalPage
    title="Community Guidelines"
    effective="2 December 2026"
    intro="These rules keep MeshTalk fun and safe. Breaking them can get you banned."
    sections={sections}
  />
);

export default CommunityGuidelines;
