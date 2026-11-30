const stellariumEndpoint = 'https://stellarium.com/sky/';

function stellariumUrl(place, time = new Date()) {
  const url = new URL(stellariumEndpoint);
  const param = value => value === 0 ? '0.000000' : value.toFixed(6);
  url.searchParams.set('lat', param(place.lat));
  url.searchParams.set('lng', param(place.lon));
  url.searchParams.set('date', time.toISOString());
  return url.href;
}

function renderStellariumModal(container) {
  container.innerHTML = `
    <section class="stellarium-view" aria-label="ท้องฟ้าปัจจุบันใน Stellarium Web">
      <div class="stellarium-toolbar">
        <label for="stellariumProvince">จุดสังเกต
          <select id="stellariumProvince" class="seaglass-select">
            ${THAI_PROVINCES.map((province, i) => `<option value="${i}" ${i === locationState.province ? 'selected' : ''}>${province.name}</option>`).join('')}
          </select>
        </label>
        <button id="stellariumLocate" type="button" class="stage-btn" aria-describedby="stellarium-location-note">ใช้ GPS</button>
        <button id="stellariumNow" type="button" class="stage-btn">กลับสู่เวลาปัจจุบัน</button>
        <button id="stellariumFullscreen" type="button" class="stage-btn">เต็มจอ</button>
        <a id="stellariumExternal" rel="noopener noreferrer" target="_blank">เปิด Stellarium ในแท็บใหม่</a>
      </div>
      <p id="stellarium-location-note" class="stellarium-note">การกดใช้ GPS จะส่งพิกัดให้ Stellarium Web เพื่อแสดงท้องฟ้าตรงตำแหน่งของคุณ</p>
      <p class="stellarium-help">ลากเพื่อหมุนท้องฟ้า · หมุนล้อเมาส์หรือจีบนิ้วเพื่อซูม · แตะเวลาใน Stellarium เพื่อย้อนหรือเร่งเวลา</p>
      <p id="stellariumStatus" class="stellarium-note" role="status"></p>
      <div id="stellariumStage" class="stellarium-stage">
        <iframe id="stellariumFrame" title="Stellarium Web · ท้องฟ้าจำลองแบบโต้ตอบ" allow="fullscreen" allowfullscreen referrerpolicy="no-referrer"></iframe>
      </div>
      <p class="stellarium-note">หากท้องฟ้าไม่แสดง ให้ใช้ลิงก์เปิดในแท็บใหม่ หรือ <a href="#sphere">เปิดบทเรียนระบบพิกัดท้องฟ้า</a></p>
    </section>`;
  const province = container.querySelector('#stellariumProvince');
  const frame = container.querySelector('#stellariumFrame');
  const stage = container.querySelector('#stellariumStage');
  const external = container.querySelector('#stellariumExternal');
  const status = container.querySelector('#stellariumStatus');
  const locate = container.querySelector('#stellariumLocate');
  let place = THAI_PROVINCES[Number(province.value)];
  let pendingLocation = 0;
  function showCurrentSky() {
    const url = stellariumUrl(place);
    frame.src = url;
    external.href = url;
    status.textContent = 'จุดสังเกต: ' + place.name + ' · ตั้งเวลาเริ่มต้นเป็นเวลาปัจจุบัน';
  }
  province.addEventListener('change', () => {
    pendingLocation++;
    locate.disabled = false;
    locationState.province = Number(province.value);
    place = THAI_PROVINCES[locationState.province];
    showCurrentSky();
  });
  container.querySelector('#stellariumNow').addEventListener('click', showCurrentSky);
  locate.addEventListener('click', () => {
    if (!navigator.geolocation) {
      status.textContent = 'เบราว์เซอร์นี้อ่าน GPS ไม่ได้ กรุณาเลือกจังหวัด';
      return;
    }
    const request = ++pendingLocation;
    locate.disabled = true;
    status.textContent = 'กำลังอ่านตำแหน่ง…';
    navigator.geolocation.getCurrentPosition(({coords}) => {
      if (!frame.isConnected || request !== pendingLocation) return;
      locate.disabled = false;
      place = {name: 'ตำแหน่ง GPS ของคุณ', lat: coords.latitude, lon: coords.longitude};
      province.selectedIndex = -1;
      showCurrentSky();
    }, () => {
      if (!frame.isConnected || request !== pendingLocation) return;
      locate.disabled = false;
      status.textContent = 'อ่านตำแหน่งไม่ได้ กรุณาเลือกจังหวัดหรืออนุญาต GPS';
    }, {timeout: 8000});
  });
  container.querySelector('#stellariumFullscreen').addEventListener('click', async () => {
    try {
      if (!stage.requestFullscreen) throw new Error('Fullscreen unavailable');
      await stage.requestFullscreen();
    } catch {
      status.textContent = 'หน้าต่างนี้เปิดเต็มจอไม่ได้ ลองเปิด Stellarium ในแท็บใหม่';
    }
  });
  showCurrentSky();
}
