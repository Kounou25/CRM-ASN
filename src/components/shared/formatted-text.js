import { parseMarkup, splitParagraphs } from "@/lib/letter-markup"
import { cn } from "@/lib/utils"

/** Texte mis en forme (**gras**, *italique*, ==surligné==), affiché en HTML. */
export function FormattedText({ text, className }) {
  return (
    <div className={cn("flex flex-col gap-3", className)}>
      {splitParagraphs(text).map((paragraph, index) => (
        <p key={index} className="whitespace-pre-line">
          {parseMarkup(paragraph).map((segment, i) => (
            <span
              key={i}
              className={cn(
                segment.bold && "font-semibold",
                segment.italic && "italic",
                segment.highlight &&
                  "rounded-sm bg-yellow-200 px-0.5 text-foreground dark:bg-yellow-500/40",
              )}
            >
              {segment.text}
            </span>
          ))}
        </p>
      ))}
    </div>
  )
}
