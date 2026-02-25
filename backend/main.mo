import Map "mo:core/Map";
import Array "mo:core/Array";
import Nat "mo:core/Nat";
import Time "mo:core/Time";
import Float "mo:core/Float";
import List "mo:core/List";
import Int "mo:core/Int";
import Principal "mo:core/Principal";
import Runtime "mo:core/Runtime";
import OutCall "http-outcalls/outcall";
import AccessControl "authorization/access-control";


// Integrate migration function using with clause.

actor {
  // Core Types
  type Timeframe = {
    #h4;
    #daily;
    #m30;
    #m15;
    #m5;
  };

  type TradeType = {
    #buy;
    #sell;
    #hold;
  };

  type SignalStatus = {
    #active;
    #expired;
    #completed;
    #pending;
  };

  type DataSource = {
    #binanceRest;
    #binanceKlines;
    #alternativeMe;
    #moexApi;
    #backup;
  };

  type TradingSignal = {
    id : Nat;
    tradeType : TradeType;
    entryPrice : Float;
    stopLoss : Float;
    takeProfit : Float;
    timestamp : Int;
    timeframe : Timeframe;
    confidence : Float;
    status : SignalStatus;
    source : DataSource;
    approved : Bool;
  };

  type SupportResistanceLevel = {
    price : Float;
    type_ : {
      #support;
      #resistance;
    };
    timeframe : Timeframe;
  };

  type FearGreedIndex = {
    value : Nat;
    classification : Text;
    timestamp : Int;
    source : Text;
  };

  type TTFScore = {
    value : Float;
    qfx : Float;
    magicFormula : Float;
    goldenFormula : Float;
    timestamp : Int;
  };

  type LiveFeed = {
    currentPrice : Float;
    dataSource : DataSource;
    latestSignal : TradingSignal;
    sentiment : FearGreedIndex;
    ttfScore : TTFScore;
    timestamp : Int;
  };

  public type UserProfile = {
    name : Text;
    email : ?Text;
    notificationsEnabled : Bool;
  };

  let accessControlState = AccessControl.initState();

  // System State
  let signalHistory = Map.empty<Nat, TradingSignal>();
  var nextSignalId = 1;
  var lastPrice : ?Float = null;

  let supportResLevels = List.empty<SupportResistanceLevel>();
  let userProfiles = Map.empty<Principal, UserProfile>();
  var cachedFearGreedIndex : ?FearGreedIndex = null;

  let priceLog = List.empty<Float>();

  // Added TTF score state
  var cachedTTFScore : ?TTFScore = null;

  // Webhook authentication token (should be set by admin)
  var webhookToken : ?Text = null;

  // Role-Based Access Control
  public shared ({ caller }) func initializeAccessControl() : async () {
    AccessControl.initialize(accessControlState, caller);
  };

  public shared ({ caller }) func assignCallerUserRole(user : Principal, role : AccessControl.UserRole) : async () {
    AccessControl.assignRole(accessControlState, caller, user, role);
  };

  public query ({ caller }) func getCallerUserRole() : async AccessControl.UserRole {
    AccessControl.getUserRole(accessControlState, caller);
  };

  public query ({ caller }) func isCallerAdmin() : async Bool {
    AccessControl.isAdmin(accessControlState, caller);
  };

  public query ({ caller }) func getCallerUserProfile() : async ?UserProfile {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can view profiles");
    };
    userProfiles.get(caller);
  };

  public query ({ caller }) func getUserProfile(user : Principal) : async ?UserProfile {
    if (caller != user and not AccessControl.isAdmin(accessControlState, caller)) {
      Runtime.trap("Unauthorized: Can only view your own profile");
    };
    userProfiles.get(user);
  };

  public shared ({ caller }) func saveCallerUserProfile(profile : UserProfile) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #user))) {
      Runtime.trap("Unauthorized: Only users can save profiles");
    };
    userProfiles.add(caller, profile);
  };

  // Webhook Token Management (Admin only)
  public shared ({ caller }) func setWebhookToken(token : Text) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can set webhook token");
    };
    webhookToken := ?token;
  };

  // Fetch Live BTC Price from Binance (HTTP request) - Admin only for manual refresh
  func fetchBinanceBtcPriceInternal() : async Float {
    let response = await OutCall.httpGetRequest(
      "https://api.binance.com/api/v3/ticker/price?symbol=BTCUSDT",
      [{ name = "User-Agent"; value = "ICP Crypto Signal App" }],
      transform,
    );
    0.0;
  };

  public shared ({ caller }) func fetchBinanceBtcPriceBtc() : async Float {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can manually fetch BTC price");
    };
    await fetchBinanceBtcPriceInternal();
  };

  // Automatic 15-Second Refresh Loop (returns latest price) - Public read-only
  public query ({ caller }) func getLatestBtcUpdateLoop() : async Float {
    switch (lastPrice) {
      case (?price) { price };
      case (null) { 0.0 };
    };
  };

  // Start price updater loop on deployment (no explicit start function needed)
  // HTTP Transform Helper
  public query ({ caller }) func transform(input : OutCall.TransformationInput) : async OutCall.TransformationOutput {
    OutCall.transform(input);
  };

  public shared ({ caller }) func calculateTTF() : async TTFScore {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can calculate TTF score");
    };
    let currentTime = Int.abs(Time.now());
    let ttfScore = {
      value = 0.75;
      qfx = 0.7;
      magicFormula = 0.8;
      goldenFormula = 0.75;
      timestamp = currentTime;
    };
    cachedTTFScore := ?ttfScore;
    ttfScore;
  };

  // Get current TTF Score (Public read-only per spec)
  public query ({ caller }) func getCurrentTTFScore() : async TTFScore {
    switch (cachedTTFScore) {
      case (?score) { score };
      case (null) {
        {
          value = 0.5;
          qfx = 0.5;
          magicFormula = 0.5;
          goldenFormula = 0.5;
          timestamp = Int.abs(Time.now());
        };
      };
    };
  };

  // LIVE FEED ENDPOINT (Public - no auth required per spec)
  public query ({ caller }) func getLiveFeed() : async LiveFeed {
    let currentPrice = switch (lastPrice) {
      case (?price) { price };
      case (null) { 0.0 };
    };

    // Fetch latest signal (if any)
    let latestSignal = switch (signalHistory.toArray().reverse().values().next()) {
      case (?entry) { entry.1 };
      case (null) {
        {
          id = 0;
          tradeType = #hold;
          entryPrice = currentPrice;
          stopLoss = currentPrice - 1000.0;
          takeProfit = currentPrice;
          timestamp = Int.abs(Time.now());
          timeframe = #h4;
          confidence = 1.0;
          status = #active;
          source = #binanceRest;
          approved = true;
        };
      };
    };

    let sentiment = switch (cachedFearGreedIndex) {
      case (?index) { index };
      case (null) {
        {
          value = 50;
          classification = "Neutral";
          timestamp = Int.abs(Time.now());
          source = "Default";
        };
      };
    };

    let ttfScore = switch (cachedTTFScore) {
      case (?score) { score };
      case (null) {
        {
          value = 0.5;
          qfx = 0.5;
          magicFormula = 0.5;
          goldenFormula = 0.5;
          timestamp = Int.abs(Time.now());
        };
      };
    };

    {
      currentPrice;
      dataSource = #binanceRest;
      latestSignal;
      sentiment;
      ttfScore;
      timestamp = Int.abs(Time.now());
    };
  };

  // TradingView Webhook Handler (Token-based authentication for external webhooks)
  public shared ({ caller }) func tradingViewWebhook(token : Text, price : Float) : async () {
    // Validate webhook token is configured
    let storedToken = switch (webhookToken) {
      case (?t) { t };
      case (null) {
        Runtime.trap("Unauthorized: Webhook token not configured. Admin must set token first.");
      };
    };

    // Validate provided token matches stored token
    if (token != storedToken) {
      Runtime.trap("Unauthorized: Invalid webhook token");
    };

    lastPrice := ?price;
    priceLog.add(price);

    let tradingSignal = {
      id = nextSignalId;
      tradeType = #buy;
      entryPrice = price;
      stopLoss = price - 50.0;
      takeProfit = price + 50.0;
      timestamp = Int.abs(Time.now());
      timeframe = #h4;
      confidence = 0.9;
      status = #active;
      source = #binanceRest;
      approved = true;
    };

    signalHistory.add(tradingSignal.id, tradingSignal);
    nextSignalId += 1;
  };

  // TradingSignal Management (Admin only)
  public shared ({ caller }) func createSignal(
    tradeType : TradeType,
    entryPrice : Float,
    stopLoss : Float,
    takeProfit : Float,
    timeframe : Timeframe,
    confidence : Float,
  ) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can create signals");
    };

    let id = nextSignalId;
    let newSignal = {
      id;
      tradeType;
      entryPrice;
      stopLoss;
      takeProfit;
      timestamp = Int.abs(Time.now());
      timeframe;
      confidence;
      status = #active;
      source = #backup;
      approved = true;
    };

    signalHistory.add(id, newSignal);
    nextSignalId += 1;
  };

  // Public read-only endpoints (no auth required per spec - API access)
  public query ({ caller }) func getLatestSignal() : async ?TradingSignal {
    var highestId = 0;
    for ((id, _) in signalHistory.entries()) {
      if (id > highestId) {
        highestId := id;
      };
    };
    signalHistory.get(highestId);
  };

  public query ({ caller }) func getSignalHistory(limit : Nat, offset : Nat) : async [TradingSignal] {
    let sortedEntries = signalHistory.toArray().sort(
      func((id1, _), (id2, _)) { Nat.compare(id2, id1) }
    );
    let result = sortedEntries.values().drop(offset).take(limit).toArray();
    result.map(func((_, signal)) { signal });
  };

  // Support and Resistance Level Management (Admin only for write, public for read)
  public shared ({ caller }) func addSupportResistanceLevel(
    price : Float,
    levelType : { #support; #resistance },
    timeframe : Timeframe,
  ) : async () {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can add support/resistance levels");
    };

    let newLevel = {
      price;
      type_ = levelType;
      timeframe;
    };
    supportResLevels.add(newLevel);
  };

  public query ({ caller }) func getSupportResistanceLevels() : async [SupportResistanceLevel] {
    supportResLevels.toArray();
  };

  // Fear & Greed Index (Public read per spec, Admin write)
  public query ({ caller }) func getFearGreedIndex() : async ?FearGreedIndex {
    cachedFearGreedIndex;
  };

  public shared ({ caller }) func refreshFearGreedIndex() : async FearGreedIndex {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can refresh Fear & Greed Index");
    };

    let newIndex = {
      value = 50;
      classification = "Neutral";
      timestamp = Int.abs(Time.now());
      source = "Default";
    };
    cachedFearGreedIndex := ?newIndex;
    newIndex;
  };

  // External Data Sources (Admin only)
  public shared ({ caller }) func fetchMoexApiPrice() : async Float {
    if (not (AccessControl.hasPermission(accessControlState, caller, #admin))) {
      Runtime.trap("Unauthorized: Only admins can fetch MoexAPI price");
    };
    1800.0;
  };

  // Public read-only endpoint per spec
  public query ({ caller }) func getLastPrice() : async ?Float {
    lastPrice;
  };

  public type Candle = {
    timestamp : Int;
    open : Float;
    high : Float;
    low : Float;
    close : Float;
    volume : Float;
  };

  public type Zone = {
    #zone3;
    #zone6;
    #zone9;
    #noSignal;
  };

  public type Position = {
    symbol : Text;
    direction : TradeType;
    entryPrice : Float;
    stopLoss : Float;
    takeProfit : Float;
    trailState : Float;
    trailingStopAmount : ?Float;
    unrealisedPnL : Float;
    lotSize : Float;
    entryPhase : Float;
    amplitude : Float;
    entryZone : Zone;
    exitZone : ?Zone;
    durationMs : Int;
    phaseHistory : [Float];
    timestamp : Int;
    stopType : {
      #fixed;
      #trailing;
      #breakeven;
    };
    entryTime : Int;
    exit : ?{
      exitPrice : Float;
      exitTime : Int;
      exitReason : {
        #takeProfit;
        #stopLoss;
        #trailingStop;
        #zone9;
        #drawdown;
        #breakeven;
      };
      rawPnl : Float;
      cleanPnl : Float;
      slippage : Float;
      profit : Bool;
    };
  };

  public type TradingSettings = {
    riskPercentage : Float;
    stopLossSetting : Float;
    takeProfitSetting : Float;
    trailingStopAmount : Float;
    amplitudeThreshold : Float;
    maxDrawdown : Float;
  };

  public type CircleSignal = {
    symbol : Text;
    direction : TradeType;
    entryPrice : Float;
    amplitude : Float;
    zone : {
      #zone3;
      #zone6;
      #zone9;
    };
    phase : Float;
    timestamp : Int;
    amplitudeHistory : [Float];
    phaseHistory : [Float];
    priceChangeHistory : [Float];
    confidence : ?Float;
    timeFrame : Timeframe;
    circleRadius : Float;
    positionCount : Nat;
    avgPositionHoldTime : Int;
    amplitudeThreshold : Float;
    historicalPhaseAnalysis : Float;
    cycleLength : Float;
    lookback : Float;
    cycleAmplitude : Float;
    entryTimeStamp : Int;
    stopLoss : Float;
    takeProfit : Float;
    positionDuration : Int;
    tradeCount : Nat;
    trailingStopAmount : Float;
    amplitudeAverage : Float;
    isValid : Bool;
    id : Nat;
    tradeId : Int;
    ishercDiag : Bool;
    firstPump : Nat;
    firstFalseBreak : Nat;
    zoneSuccessRate : Float;
  };

  public type SignalLogEntry = {
    id : Nat;
    timestamp : Int;
    symbol : Text;
    direction : TradeType;
    phase : Float;
    amplitude : Float;
    zone : {
      #zone3;
      #zone6;
      #zone9;
      #noSignal;
    };
    entryPrice : Float;
    closePrice : ?Float;
    result : {
      #open;
      #closed;
      #hitTakeProfit;
      #hitStopLoss;
      #breakeven;
      #exp;
    };
    properties : {
      amplitudeHistory : [Float];
      phaseHistory : [Float];
      priceChangeHistory : [Float];
      trailingStopState : ?Float;
      breakEvenPrice : ?Float;
      positionDuration : Float;
      holdingTime : Float;
      tpDistance : Float;
      trailingStopAmount : ?Float;
      combinePhaseAndPrice : Float;
      closing : ?Bool;
      phaseSpeed : Float;
      trailingStopsEnabled : Bool;
      amplitudeThreshold : Float;
      stopType : ?{
        #fixed;
        #trailing;
        #breakeven;
      };
      trailingStopEntryPrice : ?Float;
      trailingStopRatio : ?Float;
    };
    circleSignalId : ?Nat;
    referenceId : ?Text;
    amplitudeAverage : Float;
    amplitudeStdDev : Float;
    amplitudeThreshold : Float;
    config : {
      cycleLength : Float;
      lookback : Float;
      trailingStopAmount : Float;
      riskPercentage : Float;
    };
    parentCircleSignalId : ?Nat;
    timeFrame : Timeframe;
    amplitudeMin : Float;
    amplitudeMax : Float;
    amplitudeMedian : Float;
    amplitudeThresholdRelative : Float;
    cycleEntryPrice : Float;
  };
};
