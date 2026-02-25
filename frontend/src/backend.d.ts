import type { Principal } from "@icp-sdk/core/principal";
export interface Some<T> {
    __kind__: "Some";
    value: T;
}
export interface None {
    __kind__: "None";
}
export type Option<T> = Some<T> | None;
export interface TTFScore {
    qfx: number;
    value: number;
    magicFormula: number;
    goldenFormula: number;
    timestamp: bigint;
}
export interface TransformationOutput {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface http_header {
    value: string;
    name: string;
}
export interface http_request_result {
    status: bigint;
    body: Uint8Array;
    headers: Array<http_header>;
}
export interface TradingSignal {
    id: bigint;
    status: SignalStatus;
    timeframe: Timeframe;
    tradeType: TradeType;
    source: DataSource;
    takeProfit: number;
    approved: boolean;
    stopLoss: number;
    timestamp: bigint;
    entryPrice: number;
    confidence: number;
}
export interface LiveFeed {
    currentPrice: number;
    dataSource: DataSource;
    sentiment: FearGreedIndex;
    latestSignal: TradingSignal;
    ttfScore: TTFScore;
    timestamp: bigint;
}
export interface TransformationInput {
    context: Uint8Array;
    response: http_request_result;
}
export interface SupportResistanceLevel {
    timeframe: Timeframe;
    type: Variant_support_resistance;
    price: number;
}
export interface FearGreedIndex {
    value: bigint;
    source: string;
    timestamp: bigint;
    classification: string;
}
export interface UserProfile {
    notificationsEnabled: boolean;
    name: string;
    email?: string;
}
export enum DataSource {
    backup = "backup",
    binanceRest = "binanceRest",
    binanceKlines = "binanceKlines",
    moexApi = "moexApi",
    alternativeMe = "alternativeMe"
}
export enum SignalStatus {
    active = "active",
    expired = "expired",
    pending = "pending",
    completed = "completed"
}
export enum Timeframe {
    h4 = "h4",
    m5 = "m5",
    m15 = "m15",
    m30 = "m30",
    daily = "daily"
}
export enum TradeType {
    buy = "buy",
    hold = "hold",
    sell = "sell"
}
export enum UserRole {
    admin = "admin",
    user = "user",
    guest = "guest"
}
export enum Variant_support_resistance {
    support = "support",
    resistance = "resistance"
}
export interface backendInterface {
    addSupportResistanceLevel(price: number, levelType: Variant_support_resistance, timeframe: Timeframe): Promise<void>;
    assignCallerUserRole(user: Principal, role: UserRole): Promise<void>;
    calculateTTF(): Promise<TTFScore>;
    createSignal(tradeType: TradeType, entryPrice: number, stopLoss: number, takeProfit: number, timeframe: Timeframe, confidence: number): Promise<void>;
    fetchBinanceBtcPriceBtc(): Promise<number>;
    fetchMoexApiPrice(): Promise<number>;
    getCallerUserProfile(): Promise<UserProfile | null>;
    getCallerUserRole(): Promise<UserRole>;
    getCurrentTTFScore(): Promise<TTFScore>;
    getFearGreedIndex(): Promise<FearGreedIndex | null>;
    getLastPrice(): Promise<number | null>;
    getLatestBtcUpdateLoop(): Promise<number>;
    getLatestSignal(): Promise<TradingSignal | null>;
    getLiveFeed(): Promise<LiveFeed>;
    getSignalHistory(limit: bigint, offset: bigint): Promise<Array<TradingSignal>>;
    getSupportResistanceLevels(): Promise<Array<SupportResistanceLevel>>;
    getUserProfile(user: Principal): Promise<UserProfile | null>;
    initializeAccessControl(): Promise<void>;
    isCallerAdmin(): Promise<boolean>;
    refreshFearGreedIndex(): Promise<FearGreedIndex>;
    saveCallerUserProfile(profile: UserProfile): Promise<void>;
    setWebhookToken(token: string): Promise<void>;
    tradingViewWebhook(token: string, price: number): Promise<void>;
    transform(input: TransformationInput): Promise<TransformationOutput>;
}
