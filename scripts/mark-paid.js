'use strict';

// =====================================================================
// npm run mark-paid -- BZ-2026-0001
// بيعلم الأوردر إنه اتدفع، فالطالب يفتح فيديوهات الكورس.
// من غير رقم أوردر: بيطبع آخر 10 أوردرات وحالتها.
// =====================================================================

const env = require('../src/config/env');
const { connect, disconnect } = require('../src/db/connect');
const Order = require('../src/models/Order');
const User = require('../src/models/User');
const orderService = require('../src/services/order.service');

function money(value) {
  return Number(value || 0).toLocaleString('en-US') + ' EGP';
}

async function printRecentOrders() {
  const orders = await Order.find({}).sort({ createdAt: -1 }).limit(10).lean();
  if (!orders.length) {
    console.log('\nمفيش أي أوردرات لسه. اعمل شراء من الواجهة الأول، وبعدها شغّل الأمر ده تاني.\n');
    return;
  }
  const users = await User.find({ _id: { $in: orders.map((order) => order.user) } })
    .select('name email')
    .lean();
  const byId = new Map(users.map((user) => [String(user._id), user]));

  console.log('\nآخر ' + orders.length + ' أوردر:\n');
  console.log('  رقم الأوردر       الحالة      الإجمالي        العميل');
  console.log('  ------------------------------------------------------------------');
  orders.forEach((order) => {
    const owner = byId.get(String(order.user));
    const status = order.status === 'paid' ? 'مدفوع ✔' : 'منتظر الدفع';
    console.log(
      '  ' +
        String(order.orderNumber).padEnd(18) +
        status.padEnd(12) +
        money(order.total).padEnd(16) +
        (owner ? owner.email : String(order.user))
    );
  });
  console.log('\n  عشان تعلم أوردر مدفوع:  npm run mark-paid -- ' + orders[0].orderNumber + '\n');
}

async function main() {
  const args = process.argv.slice(2).filter((arg) => !arg.startsWith('-'));
  const orderNumber = args[0];

  await connect(env.MONGODB_URI);

  if (!orderNumber) {
    await printRecentOrders();
    await disconnect();
    return;
  }

  const result = await orderService.markOrderPaid(orderNumber, 'mark-paid-script');
  const order = result.order;
  const owner = await User.findById(order.user).select('name email').lean();

  console.log('\n[mark-paid] الأوردر: ' + order.orderNumber);
  console.log('  الحالة:   ' + order.status + (result.changed ? '  (اتغيرت دلوقتي)' : '  (كان مدفوع من قبل)'));
  console.log('  الإجمالي: ' + money(order.total));
  console.log('  العميل:   ' + (owner ? owner.name + ' — ' + owner.email : String(order.user)));
  console.log('  العناصر:');
  order.items.forEach((item) => {
    console.log('    - [' + item.type + '] ' + item.title + '  ×' + item.qty + '  (' + money(item.price) + ')');
  });
  const courses = order.items.filter((item) => item.type === 'course');
  if (courses.length) {
    console.log('\n  ✔ الطالب بقى عنده وصول لـ: ' + courses.map((item) => item.slug).join(', '));
    console.log('  اعمل Refresh للواجهة في المتصفح عشان الدروس تتفتح.');
  }
  console.log('');

  await disconnect();
}

main().catch(async (error) => {
  console.error('\n[mark-paid] فشل: ' + (error && error.message ? error.message : error) + '\n');
  await disconnect().catch(() => {});
  process.exit(1);
});
