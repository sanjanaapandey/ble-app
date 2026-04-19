const {useParams} = require('react-router-dom');

const SinglePlantInfo = () => {
    const { plantId } = useParams();
    console.log('plantId', plantId);
    return (
        <div>
            <h1>Single Plant Info Page</h1>
            {/* Add your component logic here */}
        </div>
    );
}
export default SinglePlantInfo;