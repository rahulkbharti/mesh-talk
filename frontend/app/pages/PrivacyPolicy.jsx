import LegalPage from "../components/LegalPage";

const sections = [
  {
    heading: "No accounts, no recordings",
    body: (
      <>
        MeshTalk has no sign-up. We do not ask for your name, email or phone number. Your video, audio
        and chat messages travel directly between your browser and your chat partner&apos;s browser
        (peer-to-peer, encrypted by WebRTC). We do not record, store or read them. When a direct
        connection is impossible, the encrypted stream may pass through a relay (TURN) server, which
        cannot decrypt it.
      </>
    ),
  },
  {
    heading: "What our server handles",
    body: (
      <ul>
        <li>
          <strong>Your random nickname, interests and chat mode</strong>, used to find you a match. They are
          kept in memory only while you are connected and are shared with the person you are matched with
          (only the interests you have in common are shown).
        </li>
        <li>
          <strong>Your IP address</strong>, used to limit connections and to enforce bans. We keep only a
          salted, one-way hash of it, in memory.
        </li>
        <li>
          <strong>Reports.</strong> If you report someone (or are reported), the reason, time and hashed IP
          addresses are written to our server logs for safety review.
        </li>
      </ul>
    ),
  },
  {
    heading: "What your chat partner can see",
    body: (
      <>
        Because the connection is peer-to-peer, your chat partner&apos;s browser learns your IP address,
        which reveals your approximate location and internet provider. This is true of most video chat
        services. If that concerns you, use a VPN. Your partner can also record their screen, so never
        share anything you would not want saved.
      </>
    ),
  },
  {
    heading: "Stored on your device",
    body: (
      <>
        Your browser&apos;s local storage remembers your interests, chat mode and that you confirmed you are
        18+. The app also caches its own files so it loads quickly. You can clear all of this in your
        browser settings at any time.
      </>
    ),
  },
  {
    heading: "Third parties",
    body: (
      <>
        The website is hosted on GitHub Pages and the matching server on a cloud host; both see your IP
        address in their access logs. Fonts load from Google Fonts. Connection-discovery (STUN) servers
        run by Google and Cloudflare see your IP address when a call starts. We do not use advertising or
        analytics trackers, and we do not sell data.
      </>
    ),
  },
  {
    heading: "Children",
    body: <>MeshTalk is only for people aged 18 and over. We remove anyone we believe is under 18.</>,
  },
  {
    heading: "Contact",
    body: <>Questions about privacy? Reach us through the Contact page.</>,
  },
];

const PrivacyPolicy = () => (
  <LegalPage
    title="Privacy Policy"
    effective="2 December 2026"
    intro="MeshTalk is built to know as little about you as possible. This page explains exactly what is handled, by whom, and why."
    sections={sections}
  />
);

export default PrivacyPolicy;
