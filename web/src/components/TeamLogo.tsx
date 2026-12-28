import { imageUrl } from "../utils/normalize";

type TeamLogoProps = {
  team: string;
  logoUrl?: string | null;
  size?: number;
};

/** The team's logo, or its first letter when we have no logo. */
export default function TeamLogo({ team, logoUrl, size = 128 }: TeamLogoProps) {
  const src = imageUrl(logoUrl, { size });
  return (
    <span className="team-logo" aria-hidden="true">
      {src ? <img src={src} alt="" loading="lazy" decoding="async" /> : team[0]}
    </span>
  );
}
