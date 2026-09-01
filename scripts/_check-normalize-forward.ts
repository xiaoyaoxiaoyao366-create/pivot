/**
 * 一次性自检：不连 qq-chat-exporter（从 QQ 拉群聊的那个服务），用假数据跑两步。
 *
 * 第一步 normalizeMessage：把「新版 QQ 内部消息」整理成导入格式
 * （有完整子消息列表 vs 只有卡片预览，两条路都测）。
 * 第二步 collectCandidatesFromData / expandMessage：确认合并转发能拆成候选帖，
 * 作者仍是外层转发人；卡片上的 [图片] 预览会被丢掉。
 *
 * 第三步 nextSyncCursor：有消息时游标跟这批最新时间，不能直接拨到 now（否则中间聊天会被跳过）。
 *
 * 怎么跑：npx tsx scripts/_check-normalize-forward.ts
 * 会连数据库（导入模块带了连接池），但不断言去写业务表，结束时关掉连接池。
 */
import './load-env';
import pool from '../app/lib/db';
import { collectCandidatesFromData } from '../app/lib/import-second-hand';
import { normalizeMessage } from '../app/lib/qce-client';
import { nextSyncCursor } from '../app/lib/qce-ingest';

function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(msg);
}

function main() {
  const xml = `<?xml version='1.0' encoding='UTF-8' standalone="yes"?>
<msg brief="[聊天记录]"><item layout="1">
<title color="#000000" size="34">Seeeeee的聊天记录</title>
<title color="#777777" size="26">Seeeeee: 早餐可送到宿舍楼下，早八前送到减脂期也可以吃~</title>
<title color="#777777" size="26">Seeeeee: [图片]</title>
<summary>查看5条转发消息</summary>
</item></msg>`;

  const fromXml = normalizeMessage({
    msgId: 'outer-xml',
    msgTime: 1_700_000_000,
    msgType: 8,
    senderUin: '123',
    sendNickName: 'Seeeeee',
    records: [],
    elements: [{ multiForwardMsgElement: { xmlContent: xml, resId: 'abc' } }],
  });
  const xmlEls = (fromXml?.content as { elements: any[] }).elements;
  assert(xmlEls[0]?.type === 'forward', 'xml → type forward');
  assert(xmlEls[0].data.messages.length === 1, '图片预览丢掉，只留文字');
  assert(
    xmlEls[0].data.messages[0].content.elements[0].data.text.includes('早餐'),
    'XML 预览抽出正文',
  );

  const fromRecords = normalizeMessage({
    msgId: 'outer-rec',
    msgTime: 1_700_000_000,
    msgType: 8,
    senderUin: '123',
    sendNickName: '甲',
    records: [
      {
        msgId: 'inner-1',
        msgTime: 1_700_000_001,
        senderUin: '9',
        sendNickName: '乙',
        elements: [{ textElement: { content: '出闲置自行车 200' } }],
      },
    ],
    elements: [{ multiForwardMsgElement: { resId: 'x', xmlContent: xml } }],
  });
  const recEls = (fromRecords?.content as { elements: any[] }).elements;
  assert(recEls[0].data.messages.length === 1, '有 records 时不用 XML');
  assert(recEls[0].data.messages[0].id === 'inner-1', '内层沿用 msgId');
  assert(
    recEls[0].data.messages[0].content.elements[0].data.text === '出闲置自行车 200',
    'records 文本',
  );

  const picsOnly = normalizeMessage({
    msgId: 'outer-pic',
    msgTime: 1,
    msgType: 8,
    senderUin: '1',
    records: [],
    elements: [
      {
        multiForwardMsgElement: {
          xmlContent: '<title size="34">x</title><title size="26">a: [图片]</title>',
          resId: 'z',
        },
      },
    ],
  });
  assert((picsOnly?.content as { elements: any[] }).elements[0].data.messages.length === 0, '纯图片转发无叶子');

  const candidates = collectCandidatesFromData({ messages: [fromXml, fromRecords] });
  assert(
    candidates.some((c) => c.text.includes('早餐')) && candidates.some((c) => c.text.includes('自行车')),
    'expandMessage 能拆归一化后的 forward',
  );
  assert(
    candidates.filter((c) => c.text.includes('自行车'))[0]?.uin === '123',
    '作者仍是外层转发人',
  );

  const now = 1_700_000_500_000;
  assert(nextSyncCursor(now, []) === now, '无消息：游标拨到 now');
  assert(
    nextSyncCursor(now, [1_700_000_100_000, 1_700_000_200_000]) === 1_700_000_200_000,
    '有消息：游标跟这批最新 msgTime，不跳到 now',
  );
  assert(
    nextSyncCursor(now, [now + 60_000, 1_700_000_200_000]) === 1_700_000_200_000,
    '未来时间戳忽略，避免游标跳过中间聊天',
  );

  console.log('normalize forward ok');
}

main();
pool.end();
