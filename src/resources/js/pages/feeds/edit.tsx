import FeedAddMediaTab from '@/components/feed-add-media-tab';
import FeedExistingItemsTab from '@/components/feed-existing-items-tab';
import FeedFormFields from '@/components/feed-form-fields';
import { type FeedItemForm } from '@/components/feed-item-utils';
import InputError from '@/components/input-error';
import { Button } from '@/components/ui/button';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import AppLayout from '@/layouts/app-layout';
import { type Feed, type LibraryItem } from '@/types';
import { Head, Link, useForm } from '@inertiajs/react';
import * as Tabs from '@radix-ui/react-tabs';
import { ArrowLeft } from 'lucide-react';
import { useState } from 'react';
import { flushSync } from 'react-dom';

interface EditFeedProps {
    feed: Feed;
    userLibraryItems: LibraryItem[];
}

interface FeedForm {
    title: string;
    description: string;
    website_url: string;
    is_public: boolean;
    is_hidden_from_selector: boolean;
    feed_type: 'static' | 'append';
    items: FeedItemForm[];
    display_dates: Record<number, string>;
}

const DETAILS_TAB = 0;
const ITEMS_TAB = 1;
const tabClassName =
    'min-h-11 flex-1 border-b-2 border-transparent px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-ring data-[state=active]:border-primary data-[state=active]:text-foreground';
const panelClassName = 'min-h-0 flex-1 space-y-3 overflow-y-auto py-4';

function isItemError(field: string) {
    return field === 'items' || field.startsWith('items.') || field === 'display_dates' || field.startsWith('display_dates.');
}

export default function EditFeed({ feed, userLibraryItems }: EditFeedProps) {
    const [selectedTab, setSelectedTab] = useState(DETAILS_TAB);

    return (
        <AppLayout fillViewport>
            <Head title={`Edit Feed: ${feed.title}`} />
            <div className="shrink-0 pb-3">
                <Link href={route('dashboard')} className="mb-1 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground">
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </Link>
                <h1 className="truncate text-xl font-semibold">{feed.title}</h1>
            </div>
            {/* Reinitialize the form from the server after a save. */}
            <EditFeedForm
                key={`${feed.id}-${feed.updated_at}`}
                feed={feed}
                userLibraryItems={userLibraryItems}
                selectedTab={selectedTab}
                onTabChange={setSelectedTab}
            />
        </AppLayout>
    );
}

function EditFeedForm({
    feed,
    userLibraryItems,
    selectedTab,
    onTabChange,
}: EditFeedProps & { selectedTab: number; onTabChange: (tab: number) => void }) {
    const { data, setData, processing, errors, isDirty, handleSubmit } = useEditFeedForm(feed, onTabChange);
    const [itemSearch, setItemSearch] = useState('');
    const [addMediaSearch, setAddMediaSearch] = useState('');
    const debouncedItemSearch = useDebouncedValue(itemSearch);
    const debouncedAddMediaSearch = useDebouncedValue(addMediaSearch);
    const includedItems = new Set(data.items.map((item) => item.library_item_id));
    const availableLibraryItems = userLibraryItems.filter((item) => !includedItems.has(item.id));
    const itemError = Object.entries(errors).find(([field]) => isItemError(field))?.[1];

    const showInvalidDetails = () => {
        // Reveal the invalid field before the browser tries to focus it.
        if (selectedTab !== DETAILS_TAB) flushSync(() => onTabChange(DETAILS_TAB));
    };

    return (
        <Tabs.Root value={String(selectedTab)} onValueChange={(value) => onTabChange(Number(value))} className="flex min-h-0 flex-1 flex-col">
            <Tabs.List aria-label="Edit feed" className="flex shrink-0 border-b">
                <Tabs.Trigger value="0" className={tabClassName}>
                    Details
                </Tabs.Trigger>
                <Tabs.Trigger value="1" className={tabClassName}>
                    Feed Items ({data.items.length})
                </Tabs.Trigger>
                <Tabs.Trigger value="2" className={tabClassName}>
                    Add Media ({availableLibraryItems.length})
                </Tabs.Trigger>
            </Tabs.List>

            <div className="flex min-h-0 flex-1 flex-col">
                <Tabs.Content value="0" forceMount className={`${panelClassName} data-[state=inactive]:hidden`}>
                    <form id="edit-feed-form" onSubmit={handleSubmit} onInvalidCapture={showInvalidDetails} className="space-y-4">
                        <FeedFormFields data={data} setData={setData} errors={errors} />
                    </form>
                </Tabs.Content>
                <Tabs.Content value="1" className={panelClassName}>
                    <InputError message={itemError} />
                    <FeedExistingItemsTab
                        items={data.items}
                        feedType={data.feed_type}
                        userLibraryItems={userLibraryItems}
                        displayDates={data.display_dates}
                        itemSearch={itemSearch}
                        debouncedItemSearch={debouncedItemSearch}
                        onItemsChange={(items) => setData('items', items)}
                        onDisplayDateChange={(libraryItemId, displayDate) =>
                            setData('display_dates', { ...data.display_dates, [libraryItemId]: displayDate })
                        }
                        onItemSearchChange={setItemSearch}
                    />
                </Tabs.Content>
                <Tabs.Content value="2" className={panelClassName}>
                    <FeedAddMediaTab
                        items={data.items}
                        feedType={data.feed_type}
                        availableLibraryItems={availableLibraryItems}
                        addMediaSearch={addMediaSearch}
                        debouncedAddMediaSearch={debouncedAddMediaSearch}
                        onItemsChange={(items) => setData('items', items)}
                        onAddMediaSearchChange={setAddMediaSearch}
                    />
                </Tabs.Content>
            </div>

            <div className="flex shrink-0 justify-end gap-2 border-t py-3">
                <Button asChild variant="outline">
                    <Link href={route('dashboard')}>{isDirty ? 'Cancel' : 'Close'}</Link>
                </Button>
                <Button type="submit" form="edit-feed-form" disabled={processing}>
                    {processing ? 'Saving...' : 'Save Changes'}
                </Button>
            </div>
        </Tabs.Root>
    );
}

function useEditFeedForm(feed: Feed, onTabChange: (tab: number) => void) {
    const { data, setData, put, processing, errors, isDirty } = useForm<FeedForm>({
        title: feed.title,
        description: feed.description || '',
        website_url: feed.website_url || '',
        is_public: feed.is_public,
        is_hidden_from_selector: feed.is_hidden_from_selector,
        feed_type: feed.feed_type,
        items: (feed.items ?? []).map((item) => ({
            id: item.id,
            library_item_id: item.library_item_id,
            sequence: item.sequence,
            created_at: item.created_at,
            display_date: item.display_date?.slice(0, 10),
        })),
        display_dates: {},
    });

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        put(route('feeds.update', feed.id), {
            onError: (errors) => onTabChange(Object.keys(errors).every(isItemError) ? ITEMS_TAB : DETAILS_TAB),
        });
    };

    return { data, setData, processing, errors, isDirty, handleSubmit };
}
