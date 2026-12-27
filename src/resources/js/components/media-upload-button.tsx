import FeedSelector from '@/components/feed-selector';
import SourceInputSection from '@/components/source-input-section';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet';
import { Textarea } from '@/components/ui/textarea';
import { useMediaUploadForm } from '@/hooks/use-media-upload-form';
import { useIsMobile } from '@/hooks/use-mobile';
import { formatFileSize } from '@/lib/format';
import { type Feed } from '@/types';
import * as Tabs from '@radix-ui/react-tabs';
import { AlertCircle, Globe, MonitorPlay, Upload, Video, Volume2 } from 'lucide-react';
import { useState } from 'react';
import { flushSync } from 'react-dom';

interface MediaUploadButtonProps {
    onUploadSuccess?: () => void;
    variant?: 'default' | 'destructive' | 'outline' | 'secondary' | 'ghost' | 'link';
    size?: 'default' | 'sm' | 'lg' | 'icon';
    feeds?: Feed[];
    iconOnly?: boolean;
}

const DETAILS_TAB = 0;
const FEEDS_TAB = 1;
const tabClassName =
    'min-h-11 flex-1 border-b-2 border-transparent px-2 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-ring data-[state=active]:border-primary data-[state=active]:text-foreground';

function isFeedError(field: string) {
    return field === 'feed_ids' || field.startsWith('feed_ids.');
}

export default function MediaUploadButton({
    onUploadSuccess,
    variant = 'default',
    size = 'default',
    feeds = [],
    iconOnly = false,
}: MediaUploadButtonProps) {
    const isMobile = useIsMobile();
    const [isOpen, setIsOpen] = useState(false);
    const [selectedTab, setSelectedTab] = useState(DETAILS_TAB);
    const [mediaType, setMediaType] = useState<'audio' | 'video'>('audio');

    const {
        data,
        setData,
        errors,
        processing,
        selectedFile,
        inputType,
        isDragOver,
        setIsDragOver,
        isCheckingUrl,
        isFetchingYouTubeTitle,
        urlDuplicateWarning,
        handleFileSelect,
        handleInputTypeChange,
        onUrlChange,
        handleSubmit,
        handleDrop,
        handleReset,
    } = useMediaUploadForm({
        onUploadSuccess,
        onClose: () => setIsOpen(false),
        onError: (errors) => setSelectedTab(Object.keys(errors).every(isFeedError) ? FEEDS_TAB : DETAILS_TAB),
        mediaType,
    });
    const feedError = Object.entries(errors).find(([field]) => isFeedError(field))?.[1];

    const handleOpenChange = (open: boolean) => {
        if (open) setSelectedTab(DETAILS_TAB);
        setIsOpen(open);
    };

    const showInvalidDetails = () => {
        // Reveal invalid inputs before native validation tries to focus them.
        if (selectedTab !== DETAILS_TAB) flushSync(() => setSelectedTab(DETAILS_TAB));
    };

    const handleClose = () => {
        setIsOpen(false);
        handleReset();
    };

    const duplicateWarning = urlDuplicateWarning && (
        <div className="mt-2 flex items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-800 dark:bg-amber-900/20">
            <AlertCircle className="h-4 w-4 flex-shrink-0 text-amber-600 dark:text-amber-400" />
            <p className="text-sm text-amber-800 dark:text-amber-200">{urlDuplicateWarning}</p>
        </div>
    );

    const submitLabel = processing
        ? 'Processing...'
        : isCheckingUrl || isFetchingYouTubeTitle
          ? 'Checking...'
          : inputType === 'file'
            ? 'Upload'
            : 'Add';

    return (
        <Sheet open={isOpen} onOpenChange={handleOpenChange}>
            <SheetTrigger asChild>
                <Button variant={variant} size={size}>
                    {iconOnly ? <Volume2 className="h-4 w-4" /> : <>+ Media</>}
                </Button>
            </SheetTrigger>
            <SheetContent
                side={isMobile ? 'bottom' : 'right'}
                hideClose
                className={isMobile ? 'h-svh w-full overflow-x-hidden rounded-none p-0' : 'w-full overflow-x-hidden p-0 sm:max-w-md'}
            >
                <div className="flex h-full max-w-full flex-col overflow-hidden">
                    <div className="border-b px-4 py-3">
                        <SheetTitle className="text-base">Add Media</SheetTitle>
                    </div>
                    <Tabs.Root asChild value={String(selectedTab)} onValueChange={(value) => setSelectedTab(Number(value))}>
                        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
                            <Tabs.List aria-label="Add media" className="flex shrink-0 border-b px-4">
                                <Tabs.Trigger value="0" className={tabClassName}>
                                    Details
                                </Tabs.Trigger>
                                <Tabs.Trigger value="1" className={tabClassName}>
                                    Add to Feeds{data.feed_ids.length > 0 && ` (${data.feed_ids.length})`}
                                </Tabs.Trigger>
                            </Tabs.List>
                            <div className="flex min-h-0 flex-1 flex-col">
                                <Tabs.Content
                                    value="0"
                                    forceMount
                                    onInvalidCapture={showInvalidDetails}
                                    className="min-h-0 flex-1 space-y-4 overflow-y-auto px-4 py-4 data-[state=inactive]:hidden"
                                >
                                    <div className="flex gap-1">
                                        <Button
                                            type="button"
                                            variant={inputType === 'file' ? 'default' : 'outline'}
                                            size="sm"
                                            className="h-7 px-2.5 text-xs"
                                            onClick={() => handleInputTypeChange('file')}
                                        >
                                            <Upload className="mr-1 h-3 w-3" />
                                            File
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={inputType === 'url' ? 'default' : 'outline'}
                                            size="sm"
                                            className="h-7 px-2.5 text-xs"
                                            onClick={() => handleInputTypeChange('url')}
                                        >
                                            <Globe className="mr-1 h-3 w-3" />
                                            URL
                                        </Button>
                                        <Button
                                            type="button"
                                            variant={inputType === 'youtube' ? 'default' : 'outline'}
                                            size="sm"
                                            className="h-7 px-2.5 text-xs"
                                            onClick={() => handleInputTypeChange('youtube')}
                                        >
                                            <MonitorPlay className="mr-1 h-3 w-3" />
                                            YouTube
                                        </Button>
                                    </div>

                                    <SourceInputSection
                                        inputType={inputType}
                                        url={data.url}
                                        onUrlChange={onUrlChange}
                                        isDragOver={isDragOver}
                                        onDrop={handleDrop}
                                        onDragOver={(e) => {
                                            e.preventDefault();
                                            setIsDragOver(true);
                                        }}
                                        onDragLeave={() => setIsDragOver(false)}
                                        onFileSelect={(e) => {
                                            const file = e.target.files?.[0];
                                            if (file && !handleFileSelect(file)) e.target.value = '';
                                        }}
                                        isFetchingYouTubeTitle={isFetchingYouTubeTitle}
                                        duplicateWarning={duplicateWarning}
                                        errors={errors}
                                    />

                                    {selectedFile && (
                                        <div className="text-sm text-gray-600 dark:text-gray-400">
                                            Selected: {selectedFile.name} ({formatFileSize(selectedFile.size)})
                                        </div>
                                    )}

                                    <div>
                                        <Label htmlFor="title">Title</Label>
                                        <Input
                                            id="title"
                                            value={data.title}
                                            onChange={(e) => setData('title', e.target.value)}
                                            placeholder="Enter title"
                                            required
                                        />
                                        {errors.title && <p className="mt-1 text-sm text-red-600">{errors.title}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="description">Description</Label>
                                        <Textarea
                                            id="description"
                                            value={data.description}
                                            onChange={(e) => setData('description', e.target.value)}
                                            placeholder="Enter description (optional)"
                                            rows={3}
                                        />
                                        {errors.description && <p className="mt-1 text-sm text-red-600">{errors.description}</p>}
                                    </div>

                                    <div>
                                        <Label htmlFor="published_at">Publish Date</Label>
                                        <Input
                                            id="published_at"
                                            type="date"
                                            value={data.published_at}
                                            onChange={(e) => setData('published_at', e.target.value)}
                                        />
                                        {errors.published_at && <p className="mt-1 text-sm text-red-600">{errors.published_at}</p>}
                                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">Defaults to today if not set</p>
                                    </div>

                                    <div>
                                        <Label>Media Type</Label>
                                        <div className="mt-2 flex gap-2">
                                            <Button
                                                type="button"
                                                variant={mediaType === 'audio' ? 'default' : 'outline'}
                                                size="sm"
                                                className="h-8 flex-1"
                                                onClick={() => setMediaType('audio')}
                                            >
                                                <Volume2 className="mr-1 h-3 w-3" />
                                                Audio only
                                            </Button>
                                            <Button
                                                type="button"
                                                variant={mediaType === 'video' ? 'default' : 'outline'}
                                                size="sm"
                                                className="h-8 flex-1"
                                                onClick={() => setMediaType('video')}
                                            >
                                                <Video className="mr-1 h-3 w-3" />
                                                Keep video
                                            </Button>
                                        </div>
                                        <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                                            {mediaType === 'audio' ? 'Extracts audio from video sources' : 'Keeps video as-is'}
                                        </p>
                                    </div>

                                    <div className="flex items-center space-x-2">
                                        <Checkbox
                                            id="auto_generate_chapters"
                                            checked={data.auto_generate_chapters}
                                            onCheckedChange={(checked) => setData('auto_generate_chapters', checked === true)}
                                        />
                                        <Label htmlFor="auto_generate_chapters" className="text-sm leading-none font-normal">
                                            Auto-generate chapters (transcribes & segments in the background)
                                        </Label>
                                    </div>
                                </Tabs.Content>
                                <Tabs.Content value="1" className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
                                    <FeedSelector
                                        feeds={feeds}
                                        selectedFeedIds={data.feed_ids}
                                        onChange={(feedIds) => setData('feed_ids', feedIds)}
                                        error={feedError}
                                    />
                                </Tabs.Content>
                            </div>
                            <div className="border-t px-4 py-3">
                                <div className="flex justify-end gap-2">
                                    <Button type="button" variant="outline" onClick={handleClose}>
                                        Cancel
                                    </Button>
                                    <Button type="submit" disabled={processing || isCheckingUrl || (!selectedFile && !data.url)}>
                                        {submitLabel}
                                    </Button>
                                </div>
                            </div>
                        </form>
                    </Tabs.Root>
                </div>
            </SheetContent>
        </Sheet>
    );
}
