import React, { useState } from "react";
import { VocabularyCard } from "../home/VocabularyCard";
import type { SampleWord } from "./samples";

/** The app's VocabularyCard, usable by visitors: translations come from the sample itself. */
export const LiveVocabularyCard: React.FC<{ sample: SampleWord; onDismiss: () => void }> = ({ sample, onDismiss }) => {
  const [shown, setShown] = useState<{ word?: string; example?: string }>({});
  const [input, setInput] = useState("");

  return (
    <VocabularyCard
      item={sample}
      filterInfo={null}
      onDelete={onDismiss}
      onTranslatePart={(_id, _text, type) =>
        setShown((prev) => ({
          ...prev,
          [type]: type === "word" ? sample.translation : sample.exampleTranslation,
        }))
      }
      translating={{}}
      translations={{ [sample.id]: shown }}
      practiceInput={input}
      onPracticeInputChange={(_id, value) => setInput(value)}
    />
  );
};
