import welcome from "../assets/kimo-welcome.webp";
import thinking from "../assets/kimo-thinking.webp";
import analyzing from "../assets/kimo-analyzing.webp";
import guiding from "../assets/kimo-guiding.webp";
import celebrating from "../assets/kimo-celebrating.webp";
import curious from "../assets/kimo-curious.webp";
import concerned from "../assets/kimo-concerned.webp";
import loading from "../assets/kimo-loading.webp";

const POSES = { welcome, thinking, analyzing, guiding, celebrating, curious, concerned, loading };

/**
 * KIMO, the Knowledge Intelligence & Mission Organizer.
 * pose: welcome, thinking, analyzing, guiding, celebrating, curious (empty state), concerned (error) or loading
 * size: height in rem
 * children: content of the speech bubble (optional); bubble: side of the bubble, "right", "left" or "top"
 * The image is decorative: what KIMO says is always written as text.
 */
export default function Kimo({ pose = "welcome", size = 12, bubble = "right", children, ...rest }) {
  return (
    <div className={`kimo kimo-${pose} bubble-${bubble}`} style={{ "--kimo": `${size}rem` }} {...rest}>
      <img src={POSES[pose]} alt="" width="540" height="600" draggable="false" />
      {children && <div className="speech">{children}</div>}
    </div>
  );
}
