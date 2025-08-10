const express = require('express');
const app = express()
const cors = require('cors')
const port = process.env.PORT || 3000;
const jwt = require('jsonwebtoken')

const admin = require("firebase-admin");
// const decoded = Buffer.form(process.env.FB_SERVICE_KEY, 'base64').toString('utf8')
const serviceAccount = require('./serviceAccountKey.json')



admin.initializeApp({
    credential: admin.credential.cert(serviceAccount)
});

const { MongoClient, ServerApiVersion, ObjectId } = require('mongodb');
require('dotenv').config()
app.use(express.json())
app.use(cors())








const uri = `mongodb+srv://${process.env.DB_USER}:${process.env.DB_PASS}@cluster0.5qkscdg.mongodb.net/?retryWrites=true&w=majority&appName=Cluster0`;


const client = new MongoClient(uri, {
    serverApi: {
        version: ServerApiVersion.v1,
        strict: true,
        deprecationErrors: true,
    }
});



const verifyJWTToken = async (req, res, next) => {
    // verify token 


    const authHeader = req?.headers?.authorization
    // console.log(authHeader)

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
        return res.status(401).send({ message: 'unauthorized access' })
    }

    const token = authHeader.split(' ')[1]
    // console.log('this is the token', token)
    try {
        const decoded = await admin.auth().verifyIdToken(token)
        console.log('decoded token in the server', decoded)
        req.decoded = decoded;
        next()
    }
    catch (error) {
        console.log(error)
        return res.status(401).send({ message: 'unauthorized access' })
    }




}


async function run() {
    try {


        const eventManagementCollection = client.db('eventManagement').collection('events')
        const eventManagementFuturesCollection = client.db('eventManagement').collection('futures')
        const eventManagementJoinedCollection = client.db('eventManagement').collection('joinedEvents')
        const eventManagementAnnouncementCollection = client.db('eventManagement').collection('announcement')



        // generate jwt 
        app.post('/jwt', (req, res) => {
            const user = { email: req.body.email }
            console.log(user)
            // token created 
            const token = jwt.sign(user, process.env.JWT_SECRET_KEY, {
                expiresIn: '1d'
            })
            res.send({ token: token, message: 'JWT Created Successfully' })

        })




        app.get('/upComingEvents', async (req, res) => {
            const result = await eventManagementCollection.find().toArray()
            res.send(result)
        })




        app.get('/futures', async (req, res) => {
            const result = await eventManagementFuturesCollection.find().toArray()
            res.send(result)
        })




        app.get('/upcomingEvent/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await eventManagementCollection.findOne(query)
            res.send(result)
        })
        app.get('/update/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await eventManagementCollection.findOne(query)
            res.send(result)
        })


        // FIND DATA BY EMAIL  and JWT
        app.get('/myEvent/:email', verifyJWTToken, async (req, res) => {
            // console.log(req.headers)
            // const decodedEmail = req.tokenEmail
            const email = req?.params.email;
            // console.log('login email------------', email)
            // console.log('email vvvvvvv', email)
            // console.log('decoded ------', decodedEmail)
            if (email !== req?.decoded?.email) {
                return res.status(403).send({ message: 'Forbidden Access' })
            }
            const filter = { organizerEmail: email }
            const result = await eventManagementCollection.find(filter).toArray();
            res.send(result)
        })



        app.post('/events', async (req, res) => {
            const events = req.body
            const result = await eventManagementCollection.insertOne(events)
            res.send(result)
        })

        app.post('/announcement', async (req, res) => {
            const events = req.body
            const result = await eventManagementAnnouncementCollection.insertOne(events)
            res.send(result)
        })
        app.get('/announcement', async (req, res) => {
            // const events = req.body
            const result = await eventManagementAnnouncementCollection.find().toArray()
            res.send(result)
        })




        // joined event 

        app.post('/joined-events/:id', async (req, res) => {
            const joinedEvent = req.body;
            // console.log(joinedEvent)
            const id = req.params.id
            const query = { _id: new ObjectId(id) }
            const updateDoc = {
                $set: {
                    joinedEvent: true
                },
            }
            const result = await eventManagementJoinedCollection.insertOne(joinedEvent)
            if (result.insertedId) {
                await eventManagementCollection.updateOne(query, updateDoc)
            }
            res.send(result)
        })



        // search data 
        app.get('/search/:key', async (req, res) => {
            const key = req.params.key;
            const searchQuery = {};
            if (title) {
                searchQuery.title = title
            }
            const searchEvent = await eventManagementCollection.find(searchQuery).toArray()
            res.send(searchEvent)
        })



        // my join event
        app.get('/myJoinedEvent/:email', async (req, res) => {
            const email = req.params.email;
            const filter = { organizerEmail: email }
            const joinedAll = await eventManagementJoinedCollection.find(filter).sort({ eventDate: 1 }).toArray()
            res.send(joinedAll)
        })


        app.put('/eventUpdate/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const options = { upsert: true }
            const filter = req.body;
            const updateDoc = {
                $set: filter
            }
            const result = await eventManagementCollection.updateOne(query, updateDoc, options)
            res.send(result)
        })



        app.delete('/myEvents-delete/:id', async (req, res) => {
            const id = req.params.id;
            const query = { _id: new ObjectId(id) }
            const result = await eventManagementCollection.deleteOne(query);
            res.send(result)
        })






        await client.db("admin").command({ ping: 1 });
        console.log("Pinged your deployment. You successfully connected to MongoDB!");
    } finally {

    }
}
run().catch(console.dir);



























app.get('/', (req, res) => {
    res.send('server is running assignment -> 11')
})

app.listen(port, () => {
    console.log(`server is running assignment -> 11 ${port}`)
})