import { Button } from '@/components/ui/button';
import { type Feed } from '@/types';
import { Check } from 'lucide-react';

interface FeedSelectorProps {
    feeds: Feed[];
    selectedFeedIds: number[];
    onChange: (feedIds: number[]) => void;
    error?: string;
}

export default function FeedSelector({ feeds, selectedFeedIds, onChange, error }: FeedSelectorProps) {
    return (
        <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
                {feeds.length === 0
                    ? 'You don’t have any feeds to add this media to yet.'
                    : 'Choose any feeds to add this media to after processing.'}
            </p>
            {error && (
                <p className="text-sm text-destructive" role="alert">
                    {error}
                </p>
            )}
            <div className="grid gap-2">
                {feeds.map((feed) => {
                    const isSelected = selectedFeedIds.includes(feed.id);

                    return (
                        <Button
                            key={feed.id}
                            type="button"
                            variant="outline"
                            aria-pressed={isSelected}
                            className="h-auto min-h-12 w-full justify-start gap-3 px-3 py-2 text-left whitespace-normal aria-pressed:border-primary aria-pressed:bg-primary/10"
                            onClick={() => onChange(isSelected ? selectedFeedIds.filter((id) => id !== feed.id) : [...selectedFeedIds, feed.id])}
                        >
                            <span className="size-5 shrink-0" aria-hidden="true">
                                {isSelected && <Check className="size-5 text-primary" />}
                            </span>
                            <span className="min-w-0 wrap-anywhere">
                                {feed.title}
                                {feed.is_public && <span className="ml-2 text-xs font-normal text-muted-foreground">(Public)</span>}
                            </span>
                        </Button>
                    );
                })}
            </div>
        </div>
    );
}
