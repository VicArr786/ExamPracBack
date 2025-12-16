import { IResolvers } from "@graphql-tools/utils";
import { getDB } from "../mongo";
import { ObjectId } from "mongodb";
import { createUser, validateUser, findUserById } from "../collections/userCollection";
import { signToken } from "../auth";
import { addclothing, buyClothingInDB } from "../collections/clothingCollection";
import { Clothing } from "../types/Clothing";

const coleccion = () => getDB().collection<Clothing>("clothings");

export const resolvers: IResolvers = {
    Query: {
        me: async (_, __, { user }) => {
            if (!user) return null;
            return user;
        },
        getAllClothes: async () => {
            return await coleccion().find().toArray();
        },
        // This line caused the error. Now that Clothing._id is ObjectId, this is valid.
        getClothing: async (_, { id }) => await coleccion().findOne({ _id: new ObjectId(id) }),
    },

    Mutation: {
        register: async (_, { email, password }) => {
            const userId = await createUser(email, password);
            if (!userId) throw new Error("User already exists or error creating");
            return signToken(userId);
        },

        login: async (_, { email, password }) => {
            const user = await validateUser(email, password);
            if (!user) throw new Error("Wrong credentials lil bro");
            return signToken(user._id!.toString());
        },

        addClothing: async (_, { name, size, color, price }, { user }) => {
            if (!user) throw new Error("You aint logged in lil bro");
            const newClothing: Clothing = {
                name,
                size,
                color,
                price,
                idUser: user._id!.toString()
            };
            return await addclothing(newClothing);
        },

        buyClothing: async (_, { clothingId }, { user }) => {
            if (!user) throw new Error("You aint logged in lil bro");
            await buyClothingInDB(clothingId, user._id!.toString());
            return await findUserById(user._id!.toString());
        },
    },

    User: {
        clothes: async (parent) => {
            return await coleccion().find({ idUser: parent._id!.toString() }).toArray();
        }
    }
}