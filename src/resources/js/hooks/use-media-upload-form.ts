import { useToast } from '@/hooks/use-toast';
import { useUrlHandler } from '@/hooks/use-url-handler';
import { type Errors } from '@inertiajs/core';
import { useForm } from '@inertiajs/react';
import { useState } from 'react';

type InputType = 'file' | 'url' | 'youtube';
const MAX_UPLOAD_BYTES = 512000 * 1024;

interface UseMediaUploadFormOptions {
    onUploadSuccess?: () => void;
    onClose?: () => void;
    onError?: (errors: Errors) => void;
    mediaType?: 'audio' | 'video';
}

export function useMediaUploadForm({ onUploadSuccess, onClose, onError, mediaType = 'audio' }: UseMediaUploadFormOptions) {
    const { toast } = useToast();
    const [selectedFile, setSelectedFile] = useState<File | null>(null);
    const [inputType, setInputType] = useState<InputType>('file');
    const [isDragOver, setIsDragOver] = useState(false);
    const { isCheckingUrl, isFetchingYouTubeTitle, urlDuplicateWarning, handleUrlChange, setUrlDuplicateWarning } = useUrlHandler();

    const { data, setData, post, processing, errors, reset, transform } = useForm({
        title: '',
        description: '',
        published_at: '',
        file: null as File | null,
        url: '',
        source_url: '',
        feed_ids: [] as number[],
        auto_generate_chapters: false,
    });

    const handleFileSelect = (file: File) => {
        if (file.size > MAX_UPLOAD_BYTES) {
            setSelectedFile(null);
            setData('file', null);
            toast({
                title: 'File too large',
                description: 'Files must be 500 MB or smaller.',
                variant: 'destructive',
            });
            return false;
        }

        setSelectedFile(file);
        setData('file', file);
        setData('url', '');
        setData('source_url', '');
        if (!data.title) {
            setData('title', file.name.replace(/\.[^/.]+$/, ''));
        }
        return true;
    };

    const handleInputTypeChange = (newType: InputType) => {
        setInputType(newType);
        setData('file', null);
        setData('url', '');
        setData('source_url', '');
        setData('title', '');
        setData('description', '');
        setData('published_at', '');
        setSelectedFile(null);
        setUrlDuplicateWarning(null);
    };

    const onUrlChange = (url: string) => {
        setSelectedFile(null);
        handleUrlChange(
            url,
            inputType,
            data.title,
            (key, value) => {
                if (value !== null) {
                    setData(key as 'url' | 'file' | 'source_url' | 'title', value as string);
                }
            },
            setInputType,
        );
    };

    const handleSubmit = (e: React.FormEvent) => {
        e.preventDefault();
        transform((data) => {
            const baseData = {
                title: data.title,
                description: data.description,
                published_at: data.published_at || undefined,
                feed_ids: data.feed_ids,
                media_type: mediaType,
                auto_generate_chapters: data.auto_generate_chapters,
            };
            if (inputType === 'file') {
                return { ...baseData, file: data.file };
            } else if (inputType === 'youtube') {
                return { ...baseData, source_type: 'youtube', source_url: data.url };
            } else {
                return { ...baseData, source_type: 'url', url: data.url };
            }
        });
        post(route('library.store'), {
            onError,
            onSuccess: () => {
                reset();
                setSelectedFile(null);
                onClose?.();
                onUploadSuccess?.();
            },
        });
    };

    const handleDrop = (e: React.DragEvent) => {
        e.preventDefault();
        setIsDragOver(false);
        const files = Array.from(e.dataTransfer.files);
        const mediaFile = files.find((file) => file.type.startsWith('audio/') || file.type.startsWith('video/'));
        if (mediaFile) {
            handleFileSelect(mediaFile);
        }
    };

    const handleReset = () => {
        reset();
        setSelectedFile(null);
        setUrlDuplicateWarning(null);
    };

    return {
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
    };
}
