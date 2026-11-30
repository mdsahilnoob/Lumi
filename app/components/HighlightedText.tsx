import React from 'react';
import { Text } from '@/components/ui/text';
import { splitHighlight } from '@/utils/search';

type TextProps = React.ComponentProps<typeof Text>;

interface HighlightedTextProps extends Omit<TextProps, 'children'> {
  text: string;
  term: string;
}

/**
 * Renders text with every case-insensitive occurrence of `term` highlighted.
 * The outer Text keeps the caller's typography; matches use a muted accent.
 */
export const HighlightedText: React.FC<HighlightedTextProps> = ({
  text,
  term,
  ...props
}) => {
  const parts = splitHighlight(text, term);

  if (!term.trim() || parts.every(part => !part.match)) {
    return <Text {...props}>{text}</Text>;
  }

  return (
    <Text {...props}>
      {parts.map((part, index) =>
        part.match ? (
          <Text key={`${part.text}-${index}`} className="bg-primary/20 text-foreground">
            {part.text}
          </Text>
        ) : (
          part.text
        )
      )}
    </Text>
  );
};
