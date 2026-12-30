import * as legacy from "../lib/legacy";
import * as tuya from "../lib/tuya";
import type {DefinitionWithExtend} from "../lib/types";

const te = tuya.exposes;

export const definitions: DefinitionWithExtend[] = [
    {
        fingerprint: tuya.fingerprint("TS0601", ["_TZE200_yenbr4om", "_TZE204_bdblidq3", "_TZE200_bdblidq3", "_TZE28C1000000_uqfph8ah"]),
        model: "BSEED_TS0601_cover",
        vendor: "BSEED",
        description: "Zigbee curtain switch",
        fromZigbee: [legacy.fz.tuya_cover],
        toZigbee: [legacy.tz.tuya_cover_control],
        exposes: [te.coverPosition()],
    },
    {
        fingerprint: tuya.fingerprint("TS011F", ["_TZ3008_2iwjc1vl"]),
        model: "GDG16",
        vendor: "BSEED",
        description: "UK Double socket with USB-C and power monitoring",
        extend: [
            tuya.modernExtend.tuyaBase(),
            tuya.modernExtend.tuyaMagicPacket(),
            m.deviceEndpoints({endpoints: {left: 1, right: 2}}),
            m.identify(),
            tuya.modernExtend.tuyaOnOff({
                endpoints: ["left", "right"],
                electricalMeasurements: true,
                powerOutageMemory: true,
                indicatorMode: true,
                childLock: true,
                onOffCountdown: true,
            }),
        ],
        ota: true,
        meta: {
            multiEndpoint: true,
            multiEndpointSkip: ["power", "current", "voltage", "energy", "power_outage_memory"],
        },
        configure: async (device, coordinatorEndpoint) => {
            const endpoint1 = device.getEndpoint(1);
            const endpoint2 = device.getEndpoint(2);

            await reporting.bind(endpoint1, coordinatorEndpoint, ["genOnOff", "haElectricalMeasurement", "seMetering"]);
            await reporting.bind(endpoint2, coordinatorEndpoint, ["genOnOff"]);
            await reporting.onOff(endpoint1);
            await reporting.onOff(endpoint2);

            endpoint1.saveClusterAttributeKeyValue("haElectricalMeasurement", {
                acCurrentDivisor: 1000,
                acCurrentMultiplier: 1,
                acVoltageDivisor: 1,
                acVoltageMultiplier: 1,
                acPowerDivisor: 1,
                acPowerMultiplier: 1,
            });
            endpoint1.saveClusterAttributeKeyValue("seMetering", {divisor: 100, multiplier: 1});

            await reporting.rmsVoltage(endpoint1, {change: 5});
            await reporting.rmsCurrent(endpoint1, {change: 50});
            await reporting.activePower(endpoint1, {change: 1});
            await reporting.currentSummDelivered(endpoint1);

            device.save();
        },
    },
];
