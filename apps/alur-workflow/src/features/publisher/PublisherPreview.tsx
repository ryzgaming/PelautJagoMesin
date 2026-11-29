import type { CSSProperties } from "react";
import { Box, Link2, Video } from "lucide-react";
import { money, type PublisherDocument } from "./publisher";

/** Pure presentation of the draft. It cannot charge, publish or load model assets. */
export default function PublisherPreview({
  document,
}: {
  document: PublisherDocument;
}) {
  const items = document.items.filter((item) => item.visible);
  return (
    <div
      className={"publisher-public-preview " + document.theme}
      style={{ "--page-accent": document.accent } as CSSProperties}
      aria-label="Pratinjau draf halaman publik"
    >
      <div className="publisher-preview-profile">
        <div className="publisher-preview-logo">
          {document.profile.logoText}
        </div>
        <h2>{document.profile.name}</h2>
        <p>{document.profile.bio}</p>
        <div className="publisher-preview-social">
          {document.profile.youtube && <span>YouTube</span>}
          {document.profile.instagram && <span>Instagram</span>}
        </div>
      </div>
      <div className="publisher-preview-cards">
        {items.map((item) => (
          <article className="publisher-preview-card" key={item.id}>
            {item.type === "machine" ? (
              <Box aria-hidden="true" />
            ) : item.type === "video" ? (
              <Video aria-hidden="true" />
            ) : (
              <Link2 aria-hidden="true" />
            )}
            <div>
              <strong>{item.title}</strong>
              {item.type === "machine" && (
                <span className="publisher-preview-tag">
                  {item.access === "free" ? "GRATIS" : money(item.priceIdr)}
                </span>
              )}
              {item.description && <p>{item.description}</p>}
              {item.type === "machine" && (
                <span className="publisher-preview-button">
                  {item.access === "free"
                    ? "Buka workspace"
                    : "Lihat akses mesin"}
                </span>
              )}
            </div>
          </article>
        ))}
      </div>
      {!items.length && (
        <p className="publisher-preview-footer">
          Belum ada konten yang ditampilkan.
        </p>
      )}
      <p className="publisher-preview-footer">
        Dibuat dengan OrangMesin
        <br />
        Pratinjau draf · bukan halaman yang sedang tayang
      </p>
    </div>
  );
}
