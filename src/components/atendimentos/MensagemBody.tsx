import ReactMarkdown from "react-markdown";
import { cn } from "@/lib/utils";

interface ImagemMensagem {
  url: string;
  nome: string;
}

export function MensagemBody({
  text,
  dark = false,
  onImageClick,
  imageClassName,
}: {
  text: string;
  dark?: boolean;
  onImageClick?: (imagem: ImagemMensagem) => void;
  imageClassName?: string;
}) {
  return (
    <div
      className={
        "prose prose-sm max-w-none prose-p:my-1 prose-img:my-1 prose-img:rounded-lg" +
        (dark ? " dark:prose-invert prose-invert" : " dark:prose-invert")
      }
    >
      <ReactMarkdown
        components={{
          p: ({ node, ...props }) => <p className="whitespace-pre-wrap" {...props} />,
          img: ({ node, ...props }) => {
            const url = String(props.src ?? "");
            const nome = props.alt || "Imagem do atendimento";
            const imagem = (
              <img
                {...props}
                alt={nome}
                className={cn(
                  "max-h-64 max-w-full rounded-lg border border-border/40 object-contain",
                  onImageClick && "cursor-zoom-in",
                  imageClassName,
                )}
              />
            );

            if (onImageClick) {
              return (
                <button
                  type="button"
                  className="block max-w-full rounded-lg text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => onImageClick({ url, nome })}
                  aria-label={`Ampliar ${nome}`}
                >
                  {imagem}
                </button>
              );
            }

            return (
              <a href={url} target="_blank" rel="noreferrer">
                {imagem}
              </a>
            );
          },
          a: ({ node, ...props }) => (
            <a {...props} target="_blank" rel="noreferrer" className="underline" />
          ),
        }}
      >
        {text}
      </ReactMarkdown>
    </div>
  );
}
