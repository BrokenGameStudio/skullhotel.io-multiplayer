import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { roomNumber } from '../utils/config';
import useNetwork from './useNetwork';
import networkManager from '../network/NetworkManager';

// Portes/tiroirs/rideaux sont des objets partagés dans le monde: n'importe
// quel joueur peut les ouvrir, tout le monde doit voir le même état.
// Comme pour useGame.js, on broadcast si le changement est local, et on
// applique sans re-broadcast si fromNetwork=true (évite les boucles).
const broadcastIfLocal = (action, args, fromNetwork) => {
	if (!fromNetwork && useNetwork.getState().isMultiplayer) {
		networkManager.sendStoreEvent(action, args);
	}
};

const useDoorStore = create(
	subscribeWithSelector((set) => ({
		tutorial: false,
		setTutorial: (state, fromNetwork = false) => {
			broadcastIfLocal('setTutorial', [state], fromNetwork);
			set(() => ({
				tutorial: state,
				corridor: false,
				roomDoor: [...Array(roomNumber)].map(() => false),
				tutorialHandle: false,
				corridorHandle: false,
				roomDoorHandle: [...Array(roomNumber)].map(() => false),
			}));
		},
		exit: false,
		setExit: (state, fromNetwork = false) => {
			broadcastIfLocal('setExit', [state], fromNetwork);
			set(() => ({ exit: state }));
		},
		corridor: false,
		setCorridor: (state, fromNetwork = false) => {
			broadcastIfLocal('setCorridor', [state], fromNetwork);
			set(() => ({
				corridor: state,
				tutorial: false,
				roomDoor: [...Array(roomNumber)].map(() => false),
				tutorialHandle: false,
				corridorHandle: false,
				roomDoorHandle: [...Array(roomNumber)].map(() => false),
			}));
		},

		roomDoor: [...Array(roomNumber)].map(() => false),
		bathroomDoor: false,
		bathroomDoors: [...Array(roomNumber)].map(() => false),
		desk: false,
		desks: [...Array(roomNumber)].map(() => false),
		deskPartiallyOpen: [...Array(roomNumber)].map(() => false),
		nightStand: false,
		nightStands: [...Array(roomNumber)].map(() => false),

		setRoomDoor: (number, state, fromNetwork = false) => {
			broadcastIfLocal('setRoomDoor', [number, state], fromNetwork);
			const roomDoor = [...Array(roomNumber)].map(() => false);
			roomDoor[number] = state;
			set(() => ({
				roomDoor: roomDoor,
				tutorial: false,
				corridor: false,
				tutorialHandle: false,
				corridorHandle: false,
				roomDoorHandle: [...Array(roomNumber)].map(() => false),
			}));
		},
		setBathroomDoor: (state, fromNetwork = false) => {
			broadcastIfLocal('setBathroomDoor', [state], fromNetwork);
			set(() => ({
				bathroomDoor: state,
			}));
		},
		setBathroomDoors: (number, state, fromNetwork = false) => {
			broadcastIfLocal('setBathroomDoors', [number, state], fromNetwork);
			set((current) => ({
				bathroomDoors: current.bathroomDoors.map((door, index) =>
					index === number ? state : door
				),
			}));
		},
		setDesk: (state, fromNetwork = false) => {
			broadcastIfLocal('setDesk', [state], fromNetwork);
			set(() => ({
				desk: state,
			}));
		},
		setDesks: (number, state, fromNetwork = false) => {
			broadcastIfLocal('setDesks', [number, state], fromNetwork);
			set((current) => ({
				desks: current.desks.map((desk, index) =>
					index === number ? state : desk
				),
			}));
		},
		setDeskPartiallyOpen: (number, state, fromNetwork = false) => {
			broadcastIfLocal(
				'setDeskPartiallyOpen',
				[number, state],
				fromNetwork
			);
			set((current) => ({
				deskPartiallyOpen: current.deskPartiallyOpen.map((desk, index) =>
					index === number ? state : desk
				),
			}));
		},
		setNightStand: (state, fromNetwork = false) => {
			broadcastIfLocal('setNightStand', [state], fromNetwork);
			set(() => ({
				nightStand: state,
			}));
		},
		setNightStands: (number, state, fromNetwork = false) => {
			broadcastIfLocal('setNightStands', [number, state], fromNetwork);
			set((current) => ({
				nightStands: current.nightStands.map((nightStand, index) =>
					index === number ? state : nightStand
				),
			}));
		},

		// CURTAINS
		roomCurtain: false,
		roomCurtains: [...Array(roomNumber)].map(() => false),
		bathroomCurtain: false,
		bathroomCurtains: [...Array(roomNumber)].map(() => false),

		setRoomCurtain: (state, fromNetwork = false) => {
			broadcastIfLocal('setRoomCurtain', [state], fromNetwork);
			set(() => ({
				roomCurtain: state,
			}));
		},
		setRoomCurtains: (number, state, fromNetwork = false) => {
			broadcastIfLocal('setRoomCurtains', [number, state], fromNetwork);
			set((current) => ({
				roomCurtains: current.roomCurtains.map((curtain, index) =>
					index === number ? state : curtain
				),
			}));
		},
		setBathroomCurtain: (state, fromNetwork = false) => {
			broadcastIfLocal('setBathroomCurtain', [state], fromNetwork);
			set(() => ({
				bathroomCurtain: state,
			}));
		},
		setBathroomCurtains: (number, state, fromNetwork = false) => {
			broadcastIfLocal(
				'setBathroomCurtains',
				[number, state],
				fromNetwork
			);
			set((current) => ({
				bathroomCurtains: current.bathroomCurtains.map((curtain, index) =>
					index === number ? state : curtain
				),
			}));
		},

		handlePressed: [...Array(roomNumber)].map(() => false),
		setHandlePressed: (number, state, fromNetwork = false) => {
			broadcastIfLocal('setHandlePressed', [number, state], fromNetwork);
			set((current) => ({
				handlePressed: current.handlePressed.map((handle, index) =>
					index === number ? state : handle
				),
			}));
		},

		tutorialHandle: false,
		setTutorialHandle: (state, fromNetwork = false) => {
			broadcastIfLocal('setTutorialHandle', [state], fromNetwork);
			set(() => ({
				tutorialHandle: state,
			}));
		},

		corridorHandle: false,
		setCorridorHandle: (state, fromNetwork = false) => {
			broadcastIfLocal('setCorridorHandle', [state], fromNetwork);
			set(() => ({
				corridorHandle: state,
			}));
		},

		exitHandle: false,
		setExitHandle: (state, fromNetwork = false) => {
			broadcastIfLocal('setExitHandle', [state], fromNetwork);
			set(() => ({
				exitHandle: state,
			}));
		},

		roomDoorHandle: [...Array(roomNumber)].map(() => false),
		setRoomDoorHandle: (number, state, fromNetwork = false) => {
			broadcastIfLocal('setRoomDoorHandle', [number, state], fromNetwork);
			set((current) => ({
				roomDoorHandle: current.roomDoorHandle.map((handle, index) =>
					index === number ? state : handle
				),
			}));
		},

		bathroomDoorHandle: false,
		setBathroomDoorHandle: (state, fromNetwork = false) => {
			broadcastIfLocal('setBathroomDoorHandle', [state], fromNetwork);
			set(() => ({
				bathroomDoorHandle: state,
			}));
		},

		restart: (roomNum) => {
			const numRooms = roomNum !== undefined ? roomNum : roomNumber;

			set(() => ({
				roomDoor: [...Array(numRooms)].map(() => false),
				bathroomDoor: false,
				bathroomDoors: [...Array(numRooms)].map(() => false),
				desk: false,
				desks: [...Array(numRooms)].map(() => false),
				deskPartiallyOpen: [...Array(numRooms)].map(() => false),
				nightStand: false,
				nightStands: [...Array(numRooms)].map(() => false),
				roomCurtain: false,
				roomCurtains: [...Array(numRooms)].map(() => false),
				bathroomCurtain: false,
				bathroomCurtains: [...Array(numRooms)].map(() => false),
				exit: false,
				tutorial: false,
				corridor: false,
				handlePressed: [...Array(numRooms)].map(() => false),
				tutorialHandle: false,
				corridorHandle: false,
				exitHandle: false,
				roomDoorHandle: [...Array(numRooms)].map(() => false),
				bathroomDoorHandle: false,
			}));
		},

		resetTutorial: () => {
			set(() => ({
				tutorial: false,
				tutorialHandle: false,
				bathroomDoor: false,
				bathroomCurtain: false,
				desk: false,
				nightStand: false,
				roomCurtain: false,
				bathroomDoorHandle: false,
			}));
		},
	}))
);

export default useDoorStore;
