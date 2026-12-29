import FeedbackWidget from "./FeedbackWidget";

export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <p>
        Replays from <a href="https://ballchasing.com" target="_blank" rel="noreferrer noopener">Ballchasing</a>.
        {" "}Stats extracted with <a href="https://lndrlndr.github.io/" target="_blank" rel="noreferrer noopener">CARL</a>.
        {" "}Results from <a href="https://liquipedia.net/rocketleague/Main_Page" target="_blank" rel="noreferrer noopener">Liquipedia</a>.
        {" "}Data checked by <a href="https://x.com/Borkey_" target="_blank" rel="noreferrer noopener">Borkey</a>.
        {" "}Built by <a href="https://danishsaleem.com" target="_blank" rel="noreferrer noopener">D-Money</a>.
      </p>
      <FeedbackWidget />
    </footer>
  );
}
