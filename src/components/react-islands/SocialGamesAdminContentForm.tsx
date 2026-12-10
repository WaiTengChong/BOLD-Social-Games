import { useState, type ReactNode } from "react";
import {
  linesToText,
  textToLines,
  type SgContentBank,
  type SgContentGalleryItem,
  type SgContentPayload,
} from "@/lib/sg-content-model";
import { SG_BODY, SG_CTA, SG_CTA_OUTLINE, SG_INPUT, SG_LABEL, SG_TOUCH } from "@/lib/social-games-ui-classes";

type Props = {
  draft: SgContentPayload;
  onDraftChange: (next: SgContentPayload) => void;
  onSave: () => Promise<void>;
  onPublish: () => Promise<void>;
};

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <label className="block min-w-0">
      <span className={`mb-2 block ${SG_LABEL}`}>{label}</span>
      {children}
    </label>
  );
}

function TextInput({
  value,
  onChange,
  multiline,
}: {
  value: string;
  onChange: (v: string) => void;
  multiline?: boolean;
}) {
  const className = `${SG_INPUT} w-full min-w-0`;
  if (multiline) {
    return <textarea className={`${className} min-h-24`} value={value} onChange={(e) => onChange(e.target.value)} />;
  }
  return <input className={className} value={value} onChange={(e) => onChange(e.target.value)} />;
}

export function SocialGamesAdminContentForm({ draft, onDraftChange, onSave, onPublish }: Props) {
  const [busy, setBusy] = useState<"save" | "publish" | null>(null);

  const patch = (partial: Partial<SgContentPayload>) => onDraftChange({ ...draft, ...partial });

  const updateGallery = (index: number, item: SgContentGalleryItem) => {
    const gallery = draft.gallery.map((g, i) => (i === index ? item : g));
    patch({ gallery });
  };

  const updateBank = (index: number, bank: SgContentBank) => {
    const banks = draft.banks.map((b, i) => (i === index ? bank : b));
    patch({ banks });
  };

  return (
    <div className="space-y-8">
      <section className="space-y-4">
        <h3 className={`${SG_BODY} font-normal text-primary`}>English copy</h3>
        <Field label="Venue name (EN)">
          <TextInput value={draft.venueNameEn} onChange={(venueNameEn) => patch({ venueNameEn })} />
        </Field>
        <Field label="Location (EN)">
          <TextInput value={draft.locationTextEn} onChange={(locationTextEn) => patch({ locationTextEn })} />
        </Field>
        <Field label="Description (EN)">
          <TextInput value={draft.descriptionTextEn} onChange={(descriptionTextEn) => patch({ descriptionTextEn })} multiline />
        </Field>
      </section>

      <section className="space-y-4">
        <h3 className={`${SG_BODY} font-normal text-primary`}>中文文案</h3>
        <Field label="場館名稱（中文）">
          <TextInput value={draft.venueNameZh} onChange={(venueNameZh) => patch({ venueNameZh })} />
        </Field>
        <Field label="地點（中文）">
          <TextInput value={draft.locationTextZh} onChange={(locationTextZh) => patch({ locationTextZh })} />
        </Field>
        <Field label="簡介（中文）">
          <TextInput value={draft.descriptionTextZh} onChange={(descriptionTextZh) => patch({ descriptionTextZh })} multiline />
        </Field>
      </section>

      <section>
        <Field label="Rate (MOP per person)">
          <input
            type="number"
            min={1}
            className={`${SG_INPUT} w-full max-w-xs`}
            value={draft.rateMopPerPerson}
            onChange={(e) => patch({ rateMopPerPerson: Number.parseInt(e.target.value, 10) || 0 })}
          />
        </Field>
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={`${SG_BODY} font-normal text-primary`}>Gallery</h3>
          <button
            type="button"
            className={`${SG_CTA_OUTLINE} ${SG_TOUCH} px-4 py-2 text-xs`}
            onClick={() =>
              patch({
                gallery: [...draft.gallery, { url: "", alt: "" }],
              })
            }
          >
            Add image
          </button>
        </div>
        {draft.gallery.length === 0 ? (
          <p className={`${SG_BODY} text-on-surface-variant`}>No gallery images (optional).</p>
        ) : (
          <ul className="space-y-4">
            {draft.gallery.map((item, i) => (
              <li key={i} className="space-y-2 border border-outline-variant/40 p-4">
                <Field label="Image URL (path or https)">
                  <TextInput value={item.url} onChange={(url) => updateGallery(i, { ...item, url })} />
                </Field>
                <Field label="Alt text">
                  <TextInput value={item.alt} onChange={(alt) => updateGallery(i, { ...item, alt })} />
                </Field>
                <Field label="objectPosition (optional)">
                  <TextInput
                    value={item.objectPosition ?? ""}
                    onChange={(objectPosition) =>
                      updateGallery(i, { ...item, objectPosition: objectPosition || undefined })
                    }
                  />
                </Field>
                <button
                  type="button"
                  className={`text-xs text-[#8B1538] underline`}
                  onClick={() => patch({ gallery: draft.gallery.filter((_, j) => j !== i) })}
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className={`${SG_BODY} font-normal text-primary`}>Bank transfer options</h3>
          <button
            type="button"
            className={`${SG_CTA_OUTLINE} ${SG_TOUCH} px-4 py-2 text-xs`}
            onClick={() =>
              patch({
                banks: [
                  ...draft.banks,
                  {
                    id: `bank_${draft.banks.length + 1}`,
                    labelEn: "",
                    labelZh: "",
                    iconSrc: "",
                    accountLinesEn: [],
                    accountLinesZh: [],
                  },
                ],
              })
            }
          >
            Add bank
          </button>
        </div>
        <ul className="space-y-6">
          {draft.banks.map((bank, i) => (
            <li key={bank.id || i} className="space-y-3 border border-outline-variant/40 p-4">
              <div className="grid gap-3 md:grid-cols-2">
                <Field label="ID">
                  <TextInput value={bank.id} onChange={(id) => updateBank(i, { ...bank, id })} />
                </Field>
                <Field label="Icon path">
                  <TextInput value={bank.iconSrc} onChange={(iconSrc) => updateBank(i, { ...bank, iconSrc })} />
                </Field>
                <Field label="Label (EN)">
                  <TextInput value={bank.labelEn} onChange={(labelEn) => updateBank(i, { ...bank, labelEn })} />
                </Field>
                <Field label="Label (中文)">
                  <TextInput value={bank.labelZh} onChange={(labelZh) => updateBank(i, { ...bank, labelZh })} />
                </Field>
              </div>
              <Field label="Account lines (EN, one per line)">
                <TextInput
                  multiline
                  value={linesToText(bank.accountLinesEn)}
                  onChange={(text) => updateBank(i, { ...bank, accountLinesEn: textToLines(text) })}
                />
              </Field>
              <Field label="Account lines (中文, one per line)">
                <TextInput
                  multiline
                  value={linesToText(bank.accountLinesZh)}
                  onChange={(text) => updateBank(i, { ...bank, accountLinesZh: textToLines(text) })}
                />
              </Field>
              <button
                type="button"
                className={`text-xs text-[#8B1538] underline`}
                onClick={() => patch({ banks: draft.banks.filter((_, j) => j !== i) })}
              >
                Remove bank
              </button>
            </li>
          ))}
        </ul>
      </section>

      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
        <button
          type="button"
          disabled={busy !== null}
          className={`w-full sm:w-auto ${SG_CTA_OUTLINE} ${SG_TOUCH}`}
          onClick={() => {
            void (async () => {
              setBusy("save");
              await onSave();
              setBusy(null);
            })();
          }}
        >
          {busy === "save" ? "Saving…" : "Save draft"}
        </button>
        <button
          type="button"
          disabled={busy !== null}
          className={`w-full sm:w-auto ${SG_CTA} ${SG_TOUCH}`}
          onClick={() => {
            void (async () => {
              setBusy("publish");
              await onPublish();
              setBusy(null);
            })();
          }}
        >
          {busy === "publish" ? "Publishing…" : "Publish"}
        </button>
      </div>
    </div>
  );
}