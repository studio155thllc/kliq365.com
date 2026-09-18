'use strict';

const callsAndPush = require('../../lib/callsAndPush');

/** @type {Array<object>} */
const memoryDevices = [];

async function getDevicesCol(mongo) {
  return mongo.getCollection('mobile_devices');
}

async function registerMobileDevice(mongo, userId, payload) {
  const deviceId = String(payload.device_id || '').trim();
  if (!deviceId) return { ok: false, error: 'device_id required' };

  const platform = String(payload.platform || '').toLowerCase();
  if (platform !== 'ios' && platform !== 'android') {
    return { ok: false, error: 'platform must be ios or android' };
  }

  const now = new Date().toISOString();
  const doc = {
    device_id: deviceId,
    user_id: String(userId),
    platform,
    os_version: String(payload.os_version || '').slice(0, 32) || null,
    app_version: String(payload.app_version || '').slice(0, 32) || null,
    fcm_token: payload.fcm_token ? String(payload.fcm_token) : null,
    apns_token: payload.apns_token ? String(payload.apns_token) : null,
    registered_at: now,
    updated_at: now,
  };

  const col = await getDevicesCol(mongo);
  if (col) {
    await col.updateOne({ device_id: deviceId }, { $set: doc }, { upsert: true });
  } else {
    const idx = memoryDevices.findIndex((d) => d.device_id === deviceId);
    if (idx >= 0) memoryDevices[idx] = doc;
    else memoryDevices.push(doc);
  }

  const pushToken = platform === 'android' ? doc.fcm_token : doc.apns_token || doc.fcm_token;
  if (pushToken) {
    await callsAndPush.registerPushToken(userId, pushToken, platform);
  }

  return { ok: true, device_id: deviceId, registered_at: now };
}

async function updateMobileDevice(mongo, userId, deviceId, payload) {
  const id = String(deviceId || '').trim();
  if (!id) return { ok: false, error: 'device_id required' };

  const col = await getDevicesCol(mongo);
  const filter = { device_id: id, user_id: String(userId) };
  const existing = col
    ? await col.findOne(filter)
    : memoryDevices.find((d) => d.device_id === id && d.user_id === String(userId));

  if (!existing) return { ok: false, error: 'not_found' };

  const now = new Date().toISOString();
  const updates = {
    os_version: payload.os_version != null ? String(payload.os_version).slice(0, 32) : existing.os_version,
    app_version: payload.app_version != null ? String(payload.app_version).slice(0, 32) : existing.app_version,
    fcm_token: payload.fcm_token != null ? String(payload.fcm_token) || null : existing.fcm_token,
    apns_token: payload.apns_token != null ? String(payload.apns_token) || null : existing.apns_token,
    updated_at: now,
    last_seen: now,
  };

  if (col) {
    await col.updateOne(filter, { $set: updates });
    const doc = await col.findOne(filter);
    return { ok: true, device: doc };
  }

  const idx = memoryDevices.findIndex((d) => d.device_id === id && d.user_id === String(userId));
  memoryDevices[idx] = { ...memoryDevices[idx], ...updates };
  return { ok: true, device: memoryDevices[idx] };
}

async function listMobileDevices(mongo, userId) {
  const col = await getDevicesCol(mongo);
  const projection = { fcm_token: 0, apns_token: 0 };
  if (col) {
    const devices = await col.find({ user_id: String(userId) }, { projection }).toArray();
    return { ok: true, devices };
  }
  const devices = memoryDevices
    .filter((d) => d.user_id === String(userId))
    .map(({ fcm_token: _f, apns_token: _a, ...rest }) => rest);
  return { ok: true, devices };
}

async function deleteMobileDevice(mongo, userId, deviceId) {
  const id = String(deviceId || '').trim();
  if (!id) return { ok: false, error: 'device_id required' };

  const col = await getDevicesCol(mongo);
  if (col) {
    const row = await col.findOne({ device_id: id, user_id: String(userId) });
    if (!row) return { ok: false, error: 'not_found' };
    await col.deleteOne({ device_id: id, user_id: String(userId) });
    const pushToken = row.fcm_token || row.apns_token;
    if (pushToken) await callsAndPush.removePushToken(userId, pushToken);
    return { ok: true };
  }

  const idx = memoryDevices.findIndex((d) => d.device_id === id && d.user_id === String(userId));
  if (idx < 0) return { ok: false, error: 'not_found' };
  const row = memoryDevices[idx];
  memoryDevices.splice(idx, 1);
  const pushToken = row.fcm_token || row.apns_token;
  if (pushToken) await callsAndPush.removePushToken(userId, pushToken);
  return { ok: true };
}

module.exports = {
  registerMobileDevice,
  updateMobileDevice,
  listMobileDevices,
  deleteMobileDevice,
};
