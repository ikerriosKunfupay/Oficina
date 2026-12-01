export function DraftContent({ body }: { body: string }) {
  return <div className="draft-content">
    {body.split("\n\n").map((paragraph, index) => {
      const heading = [
        "Encargo recibido", "Propuesta de estructura", "Análisis de partida", "Borrador editorial",
        "Propuesta de publicación", "Revisión automática",
      ].includes(paragraph);
      return heading ? <h3 key={index}>{paragraph}</h3> : <p key={index}>{paragraph}</p>;
    })}
  </div>;
}
