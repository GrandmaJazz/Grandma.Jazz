// Shared by the visual magazine and the document’s accessible edition details.
export const GARMENTS_INSTAGRAM_PROFILE = "https://www.instagram.com/garments_grandmajazz/";
const GARMENTS_INSTAGRAM_MESSAGE = "https://ig.me/m/garments_grandmajazz";

export function FitSizingNote({ className }: { className?: string }) {
  return (
    <div className={className}>
      <p>Start with how the piece fits on Joy in the edition. Our pre-loved pieces come from around the world. Labels vary by country and maker, including Asian sizing, and some pieces no longer have a label.</p>
      <p>Want a closer look or a measurement? We’d love to help. Tell Joy which edition or piece caught your eye.</p>
      <a className="garments-fit-message" href={GARMENTS_INSTAGRAM_MESSAGE} target="_blank" rel="noopener noreferrer">Ask Joy on Instagram</a>
      <a className="garments-fit-profile" href={GARMENTS_INSTAGRAM_PROFILE} target="_blank" rel="noopener noreferrer">Open the GARMENTS profile instead</a>
    </div>
  );
}
