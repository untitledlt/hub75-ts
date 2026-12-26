import net from 'node:net';
import { Buffer } from 'node:buffer';
type CommandPayload = Buffer | Iterable<number>;
export declare const CMD: {
    readonly CLEAR: 1;
    readonly SET_COLOR: 2;
    readonly SET_CURSOR: 3;
    readonly SET_TEXT_SIZE: 4;
    readonly SET_TEXT_WRAP: 5;
    readonly FILL_SCREEN: 6;
    readonly SET_BRIGHTNESS: 7;
    readonly SET_FONT: 8;
    readonly DRAW_LINE: 16;
    readonly DRAW_RECT: 17;
    readonly FILL_RECT: 19;
    readonly PRINT: 32;
    readonly CLOCK_START: 48;
    readonly CLOCK_STOP: 49;
    readonly CLOCK_LARGE_START: 50;
    readonly SCROLL_TEXT_START: 64;
    readonly SCROLL_TEXT_STOP: 65;
    readonly TEXT_BLOCK: 66;
    readonly SCROLL_RICH_START: 67;
    readonly FRAMEBUFFER_CHUNK: 80;
    readonly FRAMEBUFFER_FLUSH: 81;
    readonly FRAMEBUFFER_CLEAR: 82;
    readonly PING: 97;
    readonly REGION_BITMAP: 116;
    readonly REGION_BITMAP_8BIT: 117;
    readonly ALARM_START: 118;
    readonly POLICE_START: 112;
    readonly POLICE_STOP: 113;
    readonly PROGRESS_START: 114;
    readonly PROGRESS_STOP: 115;
};
export type CommandId = (typeof CMD)[keyof typeof CMD];
/** Font ids for setFont() and scrollRichStart(). */
export declare const FONT: {
    readonly DEFAULT: 0;
    readonly TOM_THUMB: 1;
    readonly ORG_01: 2;
    readonly FREE_SANS_9: 3;
    readonly FREE_SANS_12: 4;
    readonly PICOPIXEL: 5;
    readonly FREE_MONO_BOLD_12: 6;
    /** 7x12 digits and `+ - . : °` */
    readonly PANEL_DIGITS: 7;
    /** 3x5 labels */
    readonly PANEL_TINY: 8;
    /** 5x7, proportional */
    readonly PANEL_TEXT: 9;
};
export type Color = [number, number, number];
export interface ScrollSegment {
    text: string;
    color: Color;
}
export interface ScrollRichOptions {
    x: number;
    y: number;
    w: number;
    h: number;
    /** Defaults to FONT.PANEL_TEXT. */
    font?: number;
    size?: number;
    /** Higher is faster; the firmware moves one pixel every 200 / speed ms. */
    speed?: number;
    /** How long the text waits before it moves, up to 25500 ms. */
    holdMs?: number;
    segments: ScrollSegment[];
}
export type IntervalPayloadSize = 2 | 4;
export type RegionBitmapSource = string | Buffer | Iterable<number>;
export interface Command {
    id: CommandId;
    payload?: CommandPayload;
}
export interface HUB75Options {
    ip: string;
    port?: number;
    socket?: net.Socket;
}
export declare class HUB75 {
    private readonly options;
    private socket;
    private ready;
    private sendQueue;
    private pendingFrames;
    private pendingByteLength;
    private font;
    private closed;
    private reconnectTimer?;
    private cancelConnect?;
    constructor(options: HUB75Options);
    private connect;
    clear(): void;
    /** No-op keep-alive; refreshes the firmware's idle timer without drawing anything. */
    ping(): Promise<void>;
    setColor(r: number, g: number, b: number): void;
    setCursor(x: number, y: number): void;
    setTextSize(size: number): void;
    setTextWrap(wrap: boolean): void;
    fillScreen(r: number, g: number, b: number): void;
    setBrightness(level: number): void;
    setFont(fontId: number): void;
    drawLine(x0: number, y0: number, x1: number, y1: number): void;
    drawRect(x: number, y: number, w: number, h: number): void;
    fillRect(x: number, y: number, w: number, h: number): void;
    print(text: string | Buffer): void;
    clockStart(x: number, y: number, size: number, bgColor?: [number, number, number]): void;
    /** 52x12 clock: large HH:MM in the current color, small seconds beside it. */
    clockLargeStart(x: number, y: number, secondsColor: Color, bgColor?: Color): void;
    clockStop(): void;
    policeStart(intervalMs: number, payloadBytes?: IntervalPayloadSize): void;
    /**
     * Flashes blue/red like policeStart(), with white text that stays on screen.
     * The first line is the title, up to four small lines follow. Stop it with
     * policeStop().
     */
    alarmStart(intervalMs: number, lines: string[]): void;
    policeStop(): void;
    progressStart(x: number, y: number, w: number, h: number, intervalMs: number, payloadBytes?: IntervalPayloadSize): void;
    progressStop(): void;
    invalid(byteLength?: number): void;
    scrollTextStart(x: number, y: number, w: number, h: number, size: number, speed: number, text: string | Buffer, bgColor?: [number, number, number]): void;
    /**
     * Marquee with several colors in one line. Text that fits stays still. Text
     * beyond the protocol's 255-byte limit is cut off. Stop it with
     * scrollTextStop().
     */
    scrollRichStart(options: ScrollRichOptions): void;
    scrollTextStop(): void;
    textBlock(x: number, y: number, w: number, h: number, size: number, text: string | Buffer): void;
    regionBitmap(x: number, y: number, w: number, h: number, bitmap: RegionBitmapSource): void;
    regionBitmap8Bit(x: number, y: number, w: number, h: number, pixels: Buffer | Uint8Array | number[]): void;
    framebufferChunk(offset: number, pixelData: Buffer | Uint8Array | number[]): Promise<void>;
    framebufferFlush(): Promise<void>;
    framebufferClear(color?: [number, number, number]): void;
    uploadFramebuffer(pixels: Buffer, chunkPixels?: number, interChunkDelayMs?: number): Promise<void>;
    sendBatch(commands: Command[]): Promise<void>;
    send(): Promise<void>;
    close(): void;
    private sendCommand;
    private flushPendingThenSend;
    private encodeCommand;
    private enqueueFrame;
    private dispatchFrame;
    private encodePayload;
    private encodeTextPayload;
}
/** Width in pixels of text in one of the panel fonts, or in the default font. */
export declare function textWidth(text: string, font?: number, size?: number): number;
export declare function sanitizeText(input: string): string;
export declare function createIntervalPayload(intervalMs: number, payloadBytes?: IntervalPayloadSize): Buffer<ArrayBuffer>;
export declare function createRegionBitmapPayload(x: number, y: number, w: number, h: number, bitmap: RegionBitmapSource): Buffer<ArrayBuffer>;
export declare function rgb332(r: number, g: number, b: number): number;
export declare function createRegionBitmap8BitPayload(x: number, y: number, w: number, h: number, pixels: Buffer | Uint8Array | number[]): Buffer<ArrayBuffer>;
export {};
