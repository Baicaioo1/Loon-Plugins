/**
 * Soul 全能净化脚本（适配 Loon 3.5+ http-response）
 * 灵感与接口整理自 ZenmoFeiShi、ishowshu（树先生）、RuCu6、可莉。
 * 仅在本地按开关修改响应 JSON 或触发阅后即焚系统通知，不发送任何外部请求。
 */

function toBool(val, fallback) {
  if (typeof val === "boolean") return val;
  if (typeof val === "string") {
    const s = val.trim().toLowerCase();
    if (s === "true" || s === "1") return true;
    if (s === "false" || s === "0") return false;
  }
  return fallback;
}

function getArgs() {
  if (typeof $argument === "object" && $argument !== null) return $argument;
  return {};
}

(() => {
  try {
    const rawBody = typeof $response !== "undefined" ? $response.body : "";
    if (!rawBody) {
      $done({});
      return;
    }
    const url = typeof $request !== "undefined" && $request.url ? $request.url : "";
    const obj = JSON.parse(rawBody);
    if (!obj || typeof obj !== "object" || !obj.data || typeof obj.data !== "object") {
      $done({});
      return;
    }
    const args = getArgs();

    if (url.indexOf("/chat/limitInfo") !== -1) {
      delete obj.data.subMsg;
      delete obj.data.extMsg;
      delete obj.data.abValue;
      delete obj.data.freeEquityStatus;
      delete obj.data.msg;
      delete obj.data.remainFreeCount;
      delete obj.data.type;
      obj.data.limit = false;
      $done({ body: JSON.stringify(obj) });
      return;
    }

    if (url.indexOf("/user/homepage/metrics") !== -1) {
      obj.data.recentViewNum = 0;
      obj.data.showTipsCard = false;
      obj.data.showMetric = false;
      obj.data.hasHomePageLiked = false;
      if (obj.data.homePageLikedMetric && typeof obj.data.homePageLikedMetric === "object") {
        obj.data.homePageLikedMetric.addNum = 0;
        obj.data.homePageLikedMetric.likedTotalNum = 0;
        obj.data.homePageLikedMetric.hasShowHistoryDynamic = false;
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }

    if (url.indexOf("/snapchat/url") !== -1) {
      const imageUrl = obj.data.url;
      if (imageUrl && typeof imageUrl === "string") {
        $notification.post("Soul 阅后即焚", "点击查看/预览图片", imageUrl, {
          openUrl: imageUrl,
          mediaUrl: imageUrl,
        });
      }
      $done({});
      return;
    }

    if (url.indexOf("/v6/planet/config") !== -1) {
      const cleanPlanet = toBool(args.cleanPlanet, true);
      const filterPlanet = toBool(args.filterPlanet, false);
      if (!cleanPlanet && !filterPlanet) {
        $done({});
        return;
      }
      if (cleanPlanet) {
        obj.data.showRedMind = false;
        obj.data.showLuckyBag = false;
        if (Array.isArray(obj.data.coreCards)) {
          obj.data.coreCards = obj.data.coreCards.filter((card) => card && card.type !== 27);
          obj.data.coreCards.forEach((card) => {
            card.showLuckyBag = false;
            card.showRedMind = false;
          });
        }
      }
      if (filterPlanet) {
        if (obj.data.chatRoomInfo && typeof obj.data.chatRoomInfo === "object") {
          obj.data.chatRoomInfo.showChatRoom = false;
        }
        const sortIdMap = [
          ["showSoulMatch", 1],
          ["showVoiceMatch", 2],
          ["showPartyMatch", 3],
          ["showMasked", 4],
          ["showMaskedMatch", 9],
          ["showPlanetBell", 10],
        ];
        const allowed = sortIdMap
          .filter(([key]) => toBool(args[key], true))
          .map(([, id]) => id);
        if (Array.isArray(obj.data.coreCards)) {
          obj.data.coreCards = obj.data.coreCards.filter(
            (card) => card && allowed.includes(card.sortId)
          );
          obj.data.coreCards.forEach((card) => {
            card.style = 1;
            delete card.bgImg;
            delete card.iconUrl;
          });
        }
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }

    if (url.indexOf("/chatroom/getRoomTagInfo") !== -1) {
      const cleanParty = toBool(args.cleanParty, true);
      const filterPartyTabs = toBool(args.filterPartyTabs, false);
      if ((!cleanParty && !filterPartyTabs) || !Array.isArray(obj.data.res)) {
        $done({});
        return;
      }
      if (filterPartyTabs) {
        const idMap = [
          ["tabHot", 11],
          ["tabAll", 0],
          ["tabEmotion", 43],
          ["tabPersonal", 44],
          ["tabPlay", 12],
          ["tabInterest", 10],
          ["tabArgue", 6],
          ["tabStory", 5],
          ["tabChat", 4],
          ["tabHeart", 2],
        ];
        const allowed = idMap
          .filter(([key]) => toBool(args[key], true))
          .map(([, id]) => id);
        obj.data.res = obj.data.res.filter((item) => item && allowed.includes(item.id));
      }
      if (cleanParty) {
        obj.data.res.forEach((card) => {
          if (card && typeof card === "object") card.iconConfig = null;
        });
      }
      $done({ body: JSON.stringify(obj) });
      return;
    }

    $done({});
  } catch (err) {
    console.log("[SoulAllInOne] " + (err && err.message ? err.message : err));
    $done({});
  }
})();
