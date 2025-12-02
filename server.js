const express = require('express');
const axios = require('axios');
const cheerio = require('cheerio');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 3001;

app.use(cors());
app.use(express.json());
app.use(express.static('public'));

// LIFULL HOME'S URLから住所を抽出
async function extractAddress(url) {
  try {
    const response = await axios.get(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });
    const $ = cheerio.load(response.data);
    
    // LIFULL HOME'Sの新しいHTML構造に対応したセレクタ
    const selectors = [
      // 新しい構造: 所在地のdt要素の次のdd要素内のp要素
      'dt:contains("所在地") + dd p',
      'dt:contains("住所") + dd p',
      // 従来のセレクタも保持
      '.property_view_table-body',
      '.property-detail-table',
      '[class*="address"]',
      '.address',
      '.property-address',
      '.detail-address',
      '.bukken-address',
      '.property_detail_address',
      '.property-info-address',
      'td:contains("住所")',
      'th:contains("住所") + td',
      'td:contains("所在地")',
      'th:contains("所在地") + td',
      '.property_view_note_common_address',
      '.cassette_detail_spec_address'
    ];
    
    let address = '';
    for (const selector of selectors) {
      const element = $(selector);
      if (element.length > 0) {
        address = element.text().trim();
        // 住所らしい文字列かチェック（丁目まででもOK）
        if (address && address.length > 3 && 
            (address.includes('都') || address.includes('県') || address.includes('区') || address.includes('市')) &&
            (address.includes('丁目') || address.includes('番地') || /\d/.test(address))) {
          break;
        }
      }
    }
    
    // 住所が見つからない場合、ページタイトルから推測
    if (!address) {
      const title = $('title').text();
      const addressMatch = title.match(/([都道府県][^\s]*?[市区町村][^\s]*?(?:\d+丁目|[\d\-]+))/g);
      if (addressMatch) {
        address = addressMatch[0];
      }
    }
    
    if (!address) {
      throw new Error('住所情報が見つかりませんでした');
    }
    
    // 余分な空白や改行を除去
    return address.replace(/\s+/g, '').replace(/\n/g, '').trim();
  } catch (error) {
    throw new Error('住所の取得に失敗しました: ' + error.message);
  }
}

// Uber Eats配達可能性をチェック（詳細版）
function checkUberEatsDelivery(address) {
  // 蒙古タンメン中本店舗所在地データベース
  const deliveryAreas = {
    // 東京都
    tokyo: ['板橋', '豊島', '新宿', '渋谷', '品川', '台東', '墨田', '町田', '立川', '東村山'],
    // 埼玉県
    saitama: ['さいたま', '大宮', '草加', '川越', '熊谷', '久喜'],
    // 神奈川県
    kanagawa: ['横浜', '川崎', '相模原', '秦野'],
    // 千葉県
    chiba: ['千葉', '船橋', '柏', '市川'],
    // その他
    others: ['甲府', '高崎', '宇都宮', '富谷']
  };



  let deliverable = false;
  let confidence = 'low';
  let message = '蒙古タンメン中本の配達エリア外です';
  let specialMessage = '';

  // 蒙古タンメン中本店舗エリアでチェック
  for (const [region, areas] of Object.entries(deliveryAreas)) {
    const matchedArea = areas.find(area => address.includes(area));
    if (matchedArea) {
      deliverable = true;
      confidence = 'high';
      message = `🍜 蒙古タンメン中本の配達可能エリアです！（${matchedArea}エリア）`;
      specialMessage = '北極ラーメンが注文できます！';
      break;
    }
  }

  return {
    deliverable,
    confidence,
    message,
    specialMessage,
    nakamotoAvailable: deliverable
  };
}

// API エンドポイント
app.post('/api/check', async (req, res) => {
  try {
    const { url } = req.body;
    
    if (!url || !url.includes('homes.co.jp')) {
      return res.status(400).json({ error: 'LIFULL HOME\'SのURLを入力してください' });
    }
    
    const address = await extractAddress(url);
    const deliveryInfo = checkUberEatsDelivery(address);
    
    res.json({
      address,
      ...deliveryInfo
    });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

app.listen(PORT, () => {
  console.log(`サーバーが http://localhost:${PORT} で起動しました`);
});