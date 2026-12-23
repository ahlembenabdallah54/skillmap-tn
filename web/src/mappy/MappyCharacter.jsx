import welcome from "../assets/mappy-welcome.webp";
import thinking from "../assets/mappy-thinking.webp";
import analyzing from "../assets/mappy-analyzing.webp";
import guiding from "../assets/mappy-guiding.webp";
import celebrating from "../assets/mappy-celebrating.webp";
import curious from "../assets/mappy-curious.webp";
import concerned from "../assets/mappy-concerned.webp";
import loading from "../assets/mappy-loading.webp";

const POSES = { welcome, thinking, analyzing, guiding, celebrating, curious, concerned, loading };

/**
 * Mappy, the guide of SkillMap TN.
 * pose: welcome, thinking, analyzing, guiding, celebrating, curious (empty state), concerned (error) or loading
 * size: height in rem
 * children: content of the speech bubble (optional); bubble: side of the bubble, "right", "left" or "top"
 * The image is decorative: what Mappy says is always written as text.
 */
export default function Mappy({ pose = "welcome", size = 12, bubble = "right", className = "", children, ...rest }) {
  return (
    <div className={`mappy mappy-${pose} bubble-${bubble} ${className}`} style={{ "--mappy": `${size}rem` }} {...rest}>
      <img src={POSES[pose]} alt="" width="540" height="600" draggable="false" />
      {children && <div className="speech">{children}</div>}
    </div>
  );
}
